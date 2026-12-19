import { translate } from '../i18n/farmTranslations.js';

export class ApiResponseError extends Error {
  constructor(code, status) {
    super(code);
    this.name = 'ApiResponseError';
    this.code = code;
    this.status = status;
  }
}

// Proxies and restarting services can return an empty body or HTML.
export async function readJsonResponse(response) {
  try {
    const data = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new ApiResponseError('invalid_response', response.status);
  }
}

export function apiErrorText(error, language, fallback = 'unavailable') {
  if (error?.code === 'invalid_response') return translate('invalidResponse', language);
  if (language === 'en' && error?.constructor === Error && error.message) return error.message.slice(0, 240);
  return translate(fallback, language);
}
