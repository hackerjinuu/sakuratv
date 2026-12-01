import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import React from 'react';

afterEach(() => cleanup());

// next/image: render a plain <img> (no Next image server in tests).
vi.mock('next/image', () => ({
  default: ({ src, alt, fill, priority, quality, layout, objectFit, unoptimized, ...rest }) =>
    React.createElement('img', { src: typeof src === 'string' ? src : '', alt, ...rest }),
}));

// next/dynamic: resolve the loader and render the component once loaded.
vi.mock('next/dynamic', () => ({
  default: (loader) => {
    const Lazy = React.lazy(async () => ({ default: await loader() }));
    return (props) => React.createElement(React.Suspense, { fallback: null }, React.createElement(Lazy, props));
  },
}));
