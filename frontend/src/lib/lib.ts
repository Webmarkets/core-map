import { Address, Reference } from "./types";

const daysOfWeek: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

/**
 * Splits the url into multiple strings.
 * @returns The last path in a url.
 */
export function splitUrl(): string {
  const url = window.location.pathname.split("/");
  return url[url.length - 1];
}

/**
 * Constructs an address programmatically.
 * @param address Object that contains our address.
 * @returns A string containing the address.
 */
export function constructAddress(address: Address | undefined): string | undefined {
  if (!address) return;

  const addressOrder: (keyof Address)[] = ["street", "city", "state", "zip"];
  return addressOrder
    .map((key) => address[key])
    .filter(Boolean)
    .join(", ");
}

/**
 * Converts a string to an uppercase at the first index.
 * @param s String to uppercase.
 * @returns An uppercase string at the first index.
 */
export function upperCaseString(s: string | undefined): string | undefined {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : undefined;
}

/**
 * Generic function for fetching data from sanity.
 * @param query GROQ query to fetch what data we need.
 * @returns An array of that data.
 */
export async function fetchSanityData<Type>(query: string): Promise<Type[] | undefined> {
  try {
    const res = await fetch(
      `https://${import.meta.env.VITE_SANITY_PROJECT_ID}.api.sanity.io/v2025-03-19/data/query/${
        import.meta.env.VITE_SANITY_DATA_SET
      }?query=${encodeURIComponent(query)}`
    );
    const body = await res.json();
    return body.result;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

/**
 * Takes a day represented as a number and returns the appropriate string value.
 * @param day Number as a day from 0 - 6.
 * @returns A string with the appropriate day.
 */
export function getDay(day: number): string | undefined {
  return Object.keys(daysOfWeek).find((key) => daysOfWeek[key] === day);
}

/**
 * Offsets a date to be the users timezone.
 * @param date - Date to offset.
 * @returns A new offset date to the users time zone.
 */
export function offsetDate(date: Date | undefined): Date | undefined {
  if (!date) throw new Error("Not a valid date.");

  return new Date(date.setMinutes(date.getMinutes() + date.getTimezoneOffset()));
}

/**
 * Takes a day and tacks on the appropriate suffix.
 * @param day Number to add the suffix to.
 * @returns A string with the day and the suffix.
 */
export function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return `${day}th`;

  const lastDigit = day % 10;
  switch (lastDigit) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

/**
 * Joins an array of strings from a **Reference** array.
 * @param referenceArray An array of references from sanity.
 * @returns A string of joined values.
 */
export function joinReference(referenceArray: Reference[] | undefined): string | undefined {
  return referenceArray ? referenceArray.map((r) => r.name).join(" & ") : undefined;
}

/**
 * Checks to see if the ***lat*** & ***lng*** are floating point numbers.
 * @param coords Array of lat an lng coordinates.
 * @returns Whether the values in coords are floats.
 */
export function areCoordsFloats(coords: number[]) {
  let lat = coords[1];
  let lng = coords[0];

  if (typeof lat !== "number" || typeof lng !== "number") {
    return false;
  }

  const isFloat = (n: number) => !Number.isInteger(n);
  return isFloat(lat) && isFloat(lng);
}
