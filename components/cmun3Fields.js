// Form controls for the CMUN 3.0 registration form, in the style of the CMUN Connect form:
// a bold label above a plain bordered box, and the error in red beneath it.
import React from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';

// text-base: below 16px, iPhones zoom the page in when a field is focused.
export const inputClass = (error) =>
  `block w-full rounded-none border bg-white px-3 py-2.5 text-base text-ink placeholder:text-ink-500 transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:bg-paper disabled:text-ink-500 ${
    error ? 'border-primary' : 'border-ink/20'
  }`;

export function Label({ htmlFor, id, required, children }) {
  return (
    <label htmlFor={htmlFor} id={id} className="mb-2 block text-xs font-bold text-ink">
      {children}{' '}
      {/* required={null}: neither mark, for a field that does not apply yet. */}
      {required ? <span className="text-primary">*</span> : required === null ? null : <span className="font-normal text-ink-500">(optional)</span>}
    </label>
  );
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1 flex items-start gap-1 text-xs font-semibold text-primary">
      <AlertCircle size={12} aria-hidden="true" className="mt-0.5 flex-shrink-0" /> {children}
    </p>
  );
}

// A labelled input, select or textarea. The child keeps its own props; this adds the id, name,
// look and accessibility attributes.
export function Field({ id, label, required, error, help, className = '', children }) {
  const isSelect = children.type === 'select';
  const describedBy = [help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  const control = React.cloneElement(children, {
    id,
    name: children.props.name ?? id,
    className: `${inputClass(error)} ${isSelect ? 'cursor-pointer appearance-none pr-10' : ''} ${children.type === 'textarea' ? 'resize-y' : ''}`,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  });
  return (
    <div className={className}>
      <Label htmlFor={id} required={required}>{label}</Label>
      <div className="relative">
        {control}
        {isSelect && <ChevronDown aria-hidden="true" size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-500" />}
      </div>
      {help && <p id={`${id}-help`} className="mt-1 text-xs text-ink-500">{help}</p>}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function SectionHeading({ eyebrow, title }) {
  return (
    <div className="mb-6">
      <p className="eyebrow text-xs font-bold text-primary">{eyebrow}</p>
      <h2 className="mt-2 font-serif-display text-2xl font-bold text-ink">{title}</h2>
      <div className="mt-3 h-px w-12 bg-primary/40" />
    </div>
  );
}
