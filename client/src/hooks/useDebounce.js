import { useState, useEffect } from 'react';

/**
 * Custom hook to debounce a value over a given delay in milliseconds.
 *
 * @param {*} value The value to debounce
 * @param {number} delay The debounce delay in ms (default: 500ms)
 * @returns {*} The debounced value
 */
export const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;
