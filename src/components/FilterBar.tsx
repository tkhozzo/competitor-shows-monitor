import type { ReactNode } from 'react'
import {
  MONTH_OPTIONS,
  type AvailabilityFilter,
  type FilterState,
  type SortOrder,
} from '../lib/filters'

interface FilterBarProps {
  filters: FilterState
  countries: string[]
  columns: 2 | 3
  onChange: (next: FilterState) => void
  onColumnsChange: (columns: 2 | 3) => void
}

interface SelectFieldProps<T extends string | number> {
  id: string
  label: string
  value: T
  onChange: (value: T) => void
  children: ReactNode
}

function SelectField<T extends string | number>({ id, label, value, onChange, children }: SelectFieldProps<T>) {
  return (
    <label className="filter" htmlFor={id}>
      <span className="filter__label">{label}</span>
      <select
        id={id}
        className="filter__select"
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value
          onChange((typeof value === 'number' ? Number(raw) : raw) as T)
        }}
      >
        {children}
      </select>
    </label>
  )
}

/**
 * Filter bar. Each control is a <SelectField>; add future dropdowns by
 * appending another SelectField (and a key to FilterState).
 */
export function FilterBar({ filters, countries, columns, onChange, onColumnsChange }: FilterBarProps) {
  return (
    <section className="filters" aria-label="Filters">
      <SelectField<SortOrder>
        id="filter-sort"
        label="Date order"
        value={filters.sort}
        onChange={(sort) => onChange({ ...filters, sort })}
      >
        <option value="asc">Ascending</option>
        <option value="desc">Descending</option>
      </SelectField>

      <SelectField<number>
        id="filter-months"
        label="Months"
        value={filters.months}
        onChange={(months) => onChange({ ...filters, months, currentMonthOnly: false })}
      >
        {MONTH_OPTIONS.map((n) => (
          <option key={n} value={n}>
            Coming {n} {n === 1 ? 'month' : 'months'}
          </option>
        ))}
      </SelectField>

      <SelectField<string>
        id="filter-country"
        label="Country"
        value={filters.country}
        onChange={(country) => onChange({ ...filters, country })}
      >
        <option value="all">All Countries</option>
        {countries.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </SelectField>

      <SelectField<AvailabilityFilter>
        id="filter-availability"
        label="Exhibitor list"
        value={filters.availability}
        onChange={(availability) => onChange({ ...filters, availability })}
      >
        <option value="all">All</option>
        <option value="Available">Available</option>
        <option value="Not Available">Not Available</option>
      </SelectField>

      <SelectField<number>
        id="filter-columns"
        label="Columns"
        value={columns}
        onChange={(n) => onColumnsChange(n === 2 ? 2 : 3)}
      >
        <option value={2}>2 columns</option>
        <option value={3}>3 columns</option>
      </SelectField>
    </section>
  )
}
