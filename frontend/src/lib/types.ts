export type Address = {
  street: string;
  city: string;
  state: string;
  zip: string;
};

export type Reference = {
  _id: string;
  name: string;
};

export type GameType = {
  name: string;
};

export type Locations = {
  name: string;
};

// export type Location = {
//   title: string;
//   neighborhood: string;
//   coordinates: {
//     latitude: number;
//     longitude: number;
//   };
//   category: string;
// };

export type Events = {
  id: string;
  title: string;
  neighborhood: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  category: string;
};

// export type Events = {
//   _id: string;
//   eventTitle: string;
//   game: Reference;
//   games?: Reference[];
//   theme?: string;
//   image: {
//     url: string;
//     alt: string;
//   };
//   details?: any;
//   link?: string;
//   isRecurrent: boolean;
//   recurrenceInterval?: string;
//   daysOfWeek?: number[];
//   daysOfMonth?: number[];
//   dateTime: {
//     startDate: Date;
//     endDate: Date;
//     startTime: string;
//     endTime: string;
//     timeZone: string;
//   };
//   whenMonthly?: string;
//   when?: string;
//   venue: string;
//   coordinates: {
//     latitude: number;
//     longitude: number;
//   };
//   address?: Address;
//   generalLocation?: Reference;
// };

// Utility Types
export type InputIds = "Venue" | "Day" | "Game" | "Location";

export type ButtonIds = "venue" | "event" | "game" | "location";

export type SelectData = Locations[] | GameType[] | undefined;
