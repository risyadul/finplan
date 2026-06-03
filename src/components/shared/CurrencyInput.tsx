import React from 'react';
import { formatCurrency, parseCurrency } from '../../lib/format';

interface CurrencyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number;
  onChange: (val: number) => void;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({ 
  value, 
  onChange, 
  className, 
  placeholder = 'Rp 0',
  ...props 
}) => {
  const displayValue = value > 0 ? formatCurrency(value) : '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = parseCurrency(e.target.value);
    onChange(rawVal);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
      {...props}
    />
  );
};
export default CurrencyInput;
