import React from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export const inputBaseClass =
  'w-full px-3 py-2 text-sm text-[#1B2420] bg-white border border-[#C4CCC5] rounded placeholder:text-[#86928C] hover:border-[#9CA79F] focus:border-[#1B5E3F] transition-colors disabled:bg-[#F0F2EF] disabled:text-[#64716B]';

export const inputErrorClass =
  'w-full px-3 py-2 text-sm text-[#1B2420] bg-white border border-[#B91C1C] rounded placeholder:text-[#86928C] focus:border-[#991B1B] transition-colors';

export const FormField: React.FC<FormFieldProps> = ({
  id,
  label,
  required,
  error,
  hint,
  children,
}) => {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[#1B2420]">
        {label}
        {required && (
          <span className="text-[#991B1B] ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-[#991B1B]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#64716B]">{hint}</p>
      ) : null}
    </div>
  );
};
