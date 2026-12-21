import { assistantMessage } from '../i18n/assistantMessages.js';

const messages = {
  market_api_authentication_failed: 'marketAuth',
  market_api_rate_limited: 'marketLimit',
  market_api_invalid_response: 'marketInvalid',
  market_api_response_too_large: 'marketInvalid',
  market_api_not_configured: 'marketUnavailable',
  market_api_unavailable: 'marketUnavailable',
};

export function marketErrorMessage(code, language) {
  return Object.hasOwn(messages, code) ? assistantMessage(messages[code], language) : null;
}
