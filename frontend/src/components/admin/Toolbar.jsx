import { IconSearch } from './icons';

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="admin-search">
      <IconSearch />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function FilterSelect({ value, onChange, options, placeholder = 'All' }) {
  return (
    <select className="admin-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export default function Toolbar({ children }) {
  return <div className="admin-toolbar">{children}</div>;
}
