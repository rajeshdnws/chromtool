export class ScraperError extends Error {
  constructor(message: string, code: string) {
    super(message);
    this.name = 'ScraperError';
    (this as any).code = code;
  }
}

export class TimeoutError extends ScraperError {
  constructor() {
    super('Connection timed out', 'TIMEOUT');
    this.name = 'TimeoutError';
  }
}

export class BlockedError extends ScraperError {
  constructor(status: number) {
    super(`Access blocked by server (HTTP ${status})`, 'BLOCKED');
    this.name = 'BlockedError';
  }
}

export class MissingWebsiteError extends ScraperError {
  constructor() {
    super('No valid website provided', 'MISSING_WEBSITE');
    this.name = 'MissingWebsiteError';
  }
}
