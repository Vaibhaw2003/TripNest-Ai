import '@testing-library/jest-dom';

// JSDOM polyfills
if (typeof window !== 'undefined') {
  window.HTMLElement.prototype.scrollIntoView = function () {};
}
