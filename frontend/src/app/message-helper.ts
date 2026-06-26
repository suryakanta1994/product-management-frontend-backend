export type MessageType = 'success' | 'error' | '';

export abstract class MessageHelper {
  message = '';
  messageType: MessageType = '';
  private messageTimer?: ReturnType<typeof setTimeout>;

  protected setMessage(message: string, type: MessageType = 'success') {
    this.clearMessageTimer();
    this.message = message;
    this.messageType = type;
    this.messageTimer = window.setTimeout(() => this.clearMessage(), 65000);
  }


  protected showError(error: any) {
    const message = this.parseErrorMessage(error);
    this.setMessage(message, 'error');
  }


  private parseErrorMessage(error: any): string {
    if (!error) {
      return 'Unexpected error occurred.';
    }

    if (typeof error === 'string') {
      return error;
    }

    const httpError = error as { error?: any; message?: string };

    if (httpError.error) {
      if (typeof httpError.error === 'string') {
        try {
          const parsed = JSON.parse(httpError.error);
          if (parsed?.message) {
            return parsed.message;
          }
          return parsed?.message || httpError.error;
        } catch {
          return httpError.error;
        }
      }

      if (typeof httpError.error.message === 'string') {
        return httpError.error.message;
      }

      if (typeof httpError.error === 'object' && httpError.error !== null) {
        if (typeof httpError.error.message === 'string') {
          return httpError.error.message;
        }
        if (Array.isArray(httpError.error.errors) && httpError.error.errors.length > 0) {
          return httpError.error.errors[0].message || JSON.stringify(httpError.error.errors);
        }
      }
    }

    if (typeof httpError.message === 'string') {
      return httpError.message;
    }

    return 'Unexpected error occurred.';
  }

  clearMessage() {
    this.message = '';
    this.messageType = '';
    this.clearMessageTimer();
  }


  private clearMessageTimer() {
    if (this.messageTimer) {
      clearTimeout(this.messageTimer);
      this.messageTimer = undefined;
    }
  }
}

