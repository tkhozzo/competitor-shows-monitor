export type ExhibitorListStatus = 'Available' | 'Not Available'

export interface Show {
  id: string
  /** Row number in the source workbook (sheet "2027"). */
  sourceRow: number
  name: string
  month: string
  /** Original date text from the sheet, e.g. "14-17 Feb". */
  dateDisplay: string
  /** ISO date YYYY-MM-DD. */
  startDate: string
  /** ISO date YYYY-MM-DD. */
  endDate: string
  country: string
  city: string | null
  location: string | null
  organizer: string | null
  frequency: string | null
  nextEdition: string | null
  productGroups: string | null
  applicationAreas: string | null
  spaceSqm: string | null
  numExhibitors: string | null
  exhibitorCountries: string | null
  numAttendees: string | null
  attendeeCountries: string | null
  website: string | null
  websiteUrl: string | null
  exhibitorListStatus: ExhibitorListStatus
  exhibitorListUrl: string | null
  /** Optional update stamp for the "Available (Updated: DD-MMM)" badge. */
  exhibitorListUpdatedAt?: string
  pastExhibitorListUrl: string | null
  remarks: string | null
  flagship: boolean
}
