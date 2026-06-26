# Build stage
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY angular.json ./
COPY tsconfig*.json ./
COPY src ./src
COPY public ./public
RUN npm ci --silent
RUN npm run build -- --configuration=production

# Production stage
FROM nginx:alpine
COPY --from=build /app/dist/frontend /usr/share/nginx/html
COPY ./frontend/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
