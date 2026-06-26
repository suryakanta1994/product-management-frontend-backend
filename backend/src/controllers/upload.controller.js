const fs = require('fs');
const path = require('path');
const csvParser = require('csv-parser');
const ExcelJS = require('exceljs');
const { Category, Product, sequelize } = require('../models');

const uploadPath = path.resolve(process.env.UPLOAD_PATH || './uploads');

exports.bulkUpload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Upload a file' });
    }

    const filePath = req.file.path;
    const ext = path.extname(filePath).toLowerCase();

    const rows = [];
    let debug = undefined;

    if (ext === '.csv') {
      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csvParser())
          .on('data', (data) => {
            // csv-parser uses the CSV header names as object keys.
            // Our expected internal shape is:
            // { name, description, price, categoryName, image, stock }
            const normalized = {
              name: data.Name ?? data.name,
              description: data.Description ?? data.description,
              price: data.Price ?? data.price,
              categoryName: data.Category ?? data.categoryName,
              image: data.Image ?? data.image,
              stock: data.Stock ?? data.stock
            };

            rows.push(normalized);
          })
          .on('end', resolve)
          .on('error', reject);
      });
    } else {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(filePath);
      const sheet = workbook.worksheets[0];

      // Header-based mapping to support different column orders / offsets.
      // Expected headers: Name, Description, Price, Category, Image, Stock
      const headerToKey = {
        name: 'name',
        description: 'description',
        price: 'price',
        category: 'categoryName',
        categoryname: 'categoryName',
        image: 'image',
        stock: 'stock'
      };

      let headerRowIndex = null;
      const columnIndexToKey = new Map();

      sheet.eachRow({ includeEmpty: false }, (row, index) => {
        // Find the first row that looks like a header row (contains at least Name + Category)
        if (headerRowIndex !== null) return;

        const values = [];
        row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
          values.push({ colNumber, headerValue: cell.value });
        });

        const normalizedHeaders = values
          .map((v) => (v.headerValue == null ? '' : String(v.headerValue).trim().toLowerCase()))
          .filter(Boolean);

        const hasName = normalizedHeaders.includes('name');
        const hasPrice = normalizedHeaders.includes('price');
        const hasCategory = normalizedHeaders.includes('category') || normalizedHeaders.includes('categoryname');

        if (hasName && hasPrice && hasCategory) {
          headerRowIndex = index;

          for (const { colNumber, headerValue } of values) {
            const h = headerValue == null ? '' : String(headerValue).trim().toLowerCase();
            const key = headerToKey[h];
            if (key) columnIndexToKey.set(colNumber, key);
          }
        }
      });

      if (headerRowIndex === null) {
        // Fallback to the previous positional logic if we can't detect headers
        const sheetRows = [];
        sheet.eachRow({ includeEmpty: false }, (row, index) => {
          if (index === 1) return;
          sheetRows.push({
            name: row.getCell(1).value,
            description: row.getCell(2).value,
            price: row.getCell(3).value,
            categoryName: row.getCell(4).value,
            image: row.getCell(5).value,
            stock: row.getCell(6).value
          });
        });
        rows.push(...sheetRows);

        debug = {
          mode: 'xlsx-fallback-positional',
          worksheetName: sheet.name,
          rowsParsed: sheetRows.length,
          headerRowIndex: null
        };
      } else {
        const preview = [];
        sheet.eachRow({ includeEmpty: false }, (row, index) => {
          if (index <= headerRowIndex) return;

          const mapped = {};
          for (const [colNumber, key] of columnIndexToKey.entries()) {
            mapped[key] = row.getCell(colNumber).value;
          }

          // Skip completely empty mapped rows
          const hasAny = Object.values(mapped).some((v) => v != null && String(v).trim() !== '');
          if (!hasAny) return;

          rows.push(mapped);
          if (preview.length < 3) preview.push(mapped);
        });

        debug = {
          mode: 'xlsx-header-mapped',
          worksheetName: sheet.name,
          headerRowIndex,
          columnIndexToKey: Array.from(columnIndexToKey.entries()),
          firstMappedRows: preview
        };
      }
    }

    const results = [];
    await sequelize.transaction(async (transaction) => {
      const userId = req.user?.id || null;

      // Cache categories by name to avoid repeated DB roundtrips and to prevent duplicate inserts.
      // Also reduces likelihood of unique-constraint races within the same upload batch.
      const categoryNameSet = new Set(
        rows
          .map((r) => r.categoryName?.toString().trim())
          .filter((n) => n)
      );

      const categoryCache = new Map(); // name -> Category instance
      if (categoryNameSet.size > 0) {
        const existingCategories = await Category.findAll({
          where: { name: Array.from(categoryNameSet), ...(userId ? { userId } : {}) },
          transaction
        });
        for (const c of existingCategories) {
          categoryCache.set(c.name, c);
        }
      }

      for (const row of rows) {
        const categoryName = row.categoryName?.toString().trim();
        if (!row.name || !categoryName || row.price == null) {
          results.push({ row, status: 'skipped', reason: 'Missing required fields' });
          continue;
        }

        let category = categoryCache.get(categoryName);

        if (!category) {
          try {
            // Try to create (atomic attempt).
            category = await Category.create({ name: categoryName, userId }, { transaction });
            categoryCache.set(categoryName, category);
          } catch (err) {
            // If another insert won the race, fetch the existing category and proceed.
            const message = err?.message || '';
            const isUniqueViolation = message.includes('duplicate key value') || message.includes('categories_name_key');
            if (isUniqueViolation) {
              category = await Category.findOne({ where: { name: categoryName, ...(userId ? { userId } : {}) }, transaction });
              if (category) categoryCache.set(categoryName, category);
            } else {
              throw err;
            }
          }
        }

        if (!category) {
          results.push({ row, status: 'skipped', reason: 'Could not resolve category' });
          continue;
        }


        // If product doesn't exist for that category+name, insert it.
        // (Prevents duplicates when uploading same CSV multiple times.)
        const existingProduct = await Product.findOne(
          { where: { name: row.name, categoryId: category.id } },
          { transaction }
        );

        if (existingProduct) {
          results.push({ row, status: 'skipped', reason: 'Product already exists' });
          continue;
        }

        const product = await Product.create(
          {
            name: row.name,
            description: row.description || null,
            price: Number(row.price) || 0,
            categoryId: category.id,
            userId,
            image: row.image || null,
            stock: Number(row.stock) || 0
          },
          { transaction }
        );

        results.push({ row, status: 'created', productId: product.id });
      }
    });


    res.json({
      success: true,
      message: 'Upload processed',
      results,
      debug: ext !== '.csv' ? debug : undefined
    });
  } catch (error) {
    next(error);
  }
};

exports.exportProducts = async (req, res, next) => {
  try {
    const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
    const where = req.user?.id ? { userId: req.user.id } : undefined;
    const products = await Product.findAll({ where, include: [{ model: Category, as: 'category' }] });

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
      const header = 'Name,Description,Price,Category,Image,Stock\n';
      res.write(header);
      for (const product of products) {
        const row = [
          product.name,
          product.description || '',
          product.price,
          product.category?.name || '',
          product.image || '',
          product.stock
        ]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',');
        res.write(`${row}\n`);
      }
      res.end();
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Products');
    sheet.addRow(['Name', 'Description', 'Price', 'Category', 'Image', 'Stock']);
    products.forEach((product) => {
      sheet.addRow([
        product.name,
        product.description || '',
        product.price,
        product.category?.name || '',
        product.image || '',
        product.stock
      ]);
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=products.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};
