import '@testing-library/jest-dom/vitest';

// jsdom has no pointer capture
Element.prototype.hasPointerCapture ??= () => false;
