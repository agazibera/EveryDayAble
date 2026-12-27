import { TextField } from './fields.jsx';
import { Icon } from './Icon.jsx';

export function SearchField({ id, value, onChange, placeholder }) {
  return (
    <TextField id={id} label="Search" type="search" className="search-field" placeholder={placeholder}
      value={value} onChange={(event) => onChange(event.target.value)}>
      <Icon name="search" />
    </TextField>
  );
}
