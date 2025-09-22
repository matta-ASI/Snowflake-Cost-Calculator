
import React from 'react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
}

const Checkbox: React.FC<CheckboxProps> = ({ label, id, ...props }) => {
  return (
    <div className="flex items-center">
      <input
        id={id}
        type="checkbox"
        {...props}
        className="h-4 w-4 bg-slate-700 border-slate-600 rounded text-snowflake-blue focus:ring-snowflake-blue"
      />
      <label htmlFor={id} className="ml-2 block text-sm text-slate-300">
        {label}
      </label>
    </div>
  );
};

export default Checkbox;
