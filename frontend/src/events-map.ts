import {
  LngLat,
  LngLatLike,
  Map,
  Marker,
  Offset,
  Popup,
  config as mapConfig,
} from "@maptiler/sdk";
import mapCss from "@maptiler/sdk/dist/maptiler-sdk.css?inline";
import { LitElement, PropertyValues, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import styles from "./assets/styles";
import { areCoordsFloats } from "./lib/lib";
import { ButtonIds, Events, InputIds, Locations } from "./lib/types";
import locations from "./locations.json";

@customElement("events-map")
export class EventsMap extends LitElement {
  // events
  @state() events: Events[] | undefined;
  @state() filterEvents: Events[] | undefined;

  @property({ attribute: "collection" })
  private collection: string = "Blackhawk";

  @property({ attribute: "address" })
  private address: string = "Boise, ID 83705";

  @state() showMap = false;

  // filter options
  @state() locations: Locations[] | undefined;

  // responsive references
  @state() viewportWidth = window.innerWidth;
  @state() isMobile: boolean = false;

  EVENTS_DATA_QUERY = `*[_type == "event"] {
    ..., image{"url": asset->url, alt}, game->, generalLocation->
  }`;
  LOCATIONS_QUERY = `*[_type == "location"] | order(name)`;

  // Partial<T> is a utility type that makes all properties optional
  searchFilters: Partial<Record<InputIds, string>> = {};

  map: Map | undefined;
  markers: { [key: string]: Marker } = {};

  _pinSize: "sm" | "md" | "lg" = "lg";
  _pinOffsetBreakpoints = {
    sm: [28.125, 41.25, 44.177],
    md: [32.815, 48.125, 51.54],
    lg: [37.5, 55, 58.9],
  };

  pin = import.meta.env.DEV
    ? "/images/Pin.svg"
    : "/wp-content/uploads/scripts/images/Pin.svg";

  // LIFE CYCLE METHODS
  async connectedCallback() {
    super.connectedCallback();

    // this.events = await fetchSanityData<Events>(this.EVENTS_DATA_QUERY);
    this.events = locations
      .filter((location) => location.neighborhood === this.collection)
      .map((location) => {
        return {
          ...location,
        };
      });
    // this.events?.sort(this.alphaThenOthers);
    this.filterEvents = this.events;

    // this.locations = await fetchSanityData<Locations>(this.LOCATIONS_QUERY);

    this.initializeMapData();

    window.addEventListener(
      "resize",
      () => {
        this.viewportWidth = window.innerWidth;

        if (this.viewportWidth <= 768) {
          this.isMobile = true;
        } else {
          this.isMobile = false;
        }
      },
      { passive: true }
    );
  }

  protected updated(_changedProperties: PropertyValues): void {
    super.updated(_changedProperties);
    if (_changedProperties.has("isMobile") && this.isMobile) {
      this.createMap();
    }
  }

  protected firstUpdated(_changedProperties: PropertyValues): void {
    super.firstUpdated(_changedProperties);
    this.createMap();
    this.initializeMapData();
  }

  createMap() {
    const mapContainer = this.shadowRoot?.getElementById("map");
    let zoom = 12;

    if (!mapContainer) return;

    if (window.innerWidth < 450) {
      zoom = 8;
    } else if (window.innerWidth < 800) {
      zoom = 10;
    }

    mapConfig.apiKey = import.meta.env.VITE_MAPTILER_KEY;
    this.map = new Map({
      container: mapContainer,
      style: "streets-v2-pastel",
      center: [-116.2023, 43.6151],
      zoom,
    });

    this.initializeMapData();
  }

  calculatePopupOffset(
    offsetX: number,
    offsetY: number,
    pinOffsetY: number
  ): Offset {
    return {
      top: [0, offsetY - pinOffsetY],
      right: [-offsetX, -pinOffsetY],
      bottom: [0, -(offsetY + pinOffsetY)],
      left: [offsetX, -pinOffsetY],
      "top-right": [-offsetX, offsetY - pinOffsetY],
      "top-left": [offsetX, offsetY - pinOffsetY],
      "bottom-right": [-offsetX, -(offsetY + pinOffsetY)],
      "bottom-left": [offsetX, -(offsetY + pinOffsetY)],
    } as Offset;
  }

  async initializeMapData() {
    if (!this.map || !this.events) return;

    await this.map.onLoadAsync();
    this.map.resize();
    setTimeout(() => this.map?.resize(), 1000);
    if (this.events.length > 0) {
      this.updateMarkers(this.map);
    }
  }

  generateMarkerHTML(event: Events): HTMLElement {
    const markerHTML = document.createElement("a");
    markerHTML.setAttribute("id", `${event.id}-pin`);
    markerHTML.classList.add("location-marker");
    markerHTML.innerHTML = /*html*/ `
      <img src="${this.pin}" alt="Map Pin" />
    `;

    markerHTML.addEventListener("click", () => {
      this.zoomOnClick(event.id);
    });

    return markerHTML;
  }

  updateMarkers(map: Map) {
    if (!map || !this.events) return;

    const offsetX = this._pinOffsetBreakpoints[this._pinSize][0];
    const offsetY = this._pinOffsetBreakpoints[this._pinSize][0];
    const pinOffsetY = 19;

    Object.values(this.markers).forEach((marker) => marker.remove());

    for (let i = 0; i < this.events.length; i++) {
      const event: Events = this.events[i];
      const id: string = event.id;
      const coords: LngLatLike = [
        event.coordinates.longitude,
        event.coordinates.latitude,
      ];

      // skip over events that do not have floating point coords
      if (!areCoordsFloats(coords)) {
        console.error(
          `${event.title} coordinates are not floating point numbers:`,
          coords
        );
        continue;
      }

      let marker = this.markers[id];
      const element = this.generateMarkerHTML(event);
      marker = this.markers[id] = new Marker({
        element,
        offset: [0, -pinOffsetY],
      }).setLngLat(coords);

      let popup = new Popup({
        offset: this.calculatePopupOffset(offsetX, offsetY, pinOffsetY),
      }).setHTML(`<h4>${event.title}</h4>`);

      marker.setPopup(popup);
      popup._closeButton.addEventListener("click", () => {
        marker.togglePopup();
      });

      marker.addTo(map);
    }
  }

  /**
   * Handles zooming in on a marker.
   * @param id ID for the marker we want to zoom in on.
   * @returns Exits if there is no map.
   */
  zoomOnClick(id: string): void {
    if (!this.map) return;
    const marker = this.markers[id];
    if (!marker.getPopup().isOpen()) {
      this.map.flyTo({
        center: marker.getLngLat(),
        zoom: 13,
        duration: 3000,
      });
    }
  }

  /**
   * Zooms to a location where markers are placed.
   * @param zoomAmount How much we want to zoom.
   * @param averageLngLat Average lat and lng of the markers at a location.
   */
  zoomToLocation(zoomAmount: 8.5 | 3.25, averageLngLat?: LngLat) {
    if (!this.map) return;

    this.map.flyTo({
      center: averageLngLat ? averageLngLat : [-96.5, 39.5],
      zoom: zoomAmount,
      duration: 5000,
    });
  }

  /**
   * Calculates the average lat and lng for events.
   * @param events Events we to calculate lat and lng
   * @returns LngLat object.
   */
  averageLngLat(events: Events[]): LngLat {
    let averageLng = 0;
    let averageLat = 0;
    const length = events.length;

    events.forEach((event) => {
      averageLng += event.coordinates.longitude;
      averageLat += event.coordinates.latitude;
    });

    return LngLat.convert([averageLng / length, averageLat / length]);
  }

  /**
   * Helper function for sort() to sort in alphabetical order.
   * @param a First event
   * @param b Second Event
   * @returns Strings in alphabetical order.
   */
  // alphaThenOthers(a: Events, b: Events) {
  //   const firstChar = (s: string) => {
  //     const t = s.trim();
  //     return t ? t[0].toLowerCase() : "";
  //   };

  //   const fa = firstChar(a.venue);
  //   const fb = firstChar(b.venue);

  //   const isSpecialA = !/^[a-z]/.test(fa);
  //   const isSpecialB = !/^[a-z]/.test(fb);

  //   if (isSpecialA === isSpecialB) {
  //     return a.venue.localeCompare(b.venue, undefined, { sensitivity: "base" });
  //   }

  //   return isSpecialA ? 1 : -1;
  // }

  /**
   * Used for displaying a button that clears an input field.
   * @param searchValue Value of the search field we want to clear.
   * @param btnId Id of the button we are pressing.
   * @returns String for display block or display none.
   */
  displayClearIcon(
    searchValue: string | undefined,
    btnId?: ButtonIds
  ): string | undefined {
    if (!btnId) return;
    const clearIcon = this.shadowRoot?.querySelector(`#clear-${btnId}`)
      ?.children[0] as HTMLElement;
    return searchValue
      ? (clearIcon.style.display = "block")
      : (clearIcon.style.display = "none");
  }

  /**
   * Handles searching with an input field.
   * @param inputFieldId Id of the input field we are searching with.
   * @param btnId Id for the button used for clearing the field.
   */
  handleSearch(inputFieldId: InputIds, btnId?: ButtonIds) {
    const searchInput = this.shadowRoot?.querySelector<
      HTMLInputElement | HTMLSelectElement
    >(`#search${inputFieldId}`);
    const searchQuery = searchInput?.value.toLowerCase();

    // check edge cases
    if (!this.map || !this.filterEvents) return;

    if (!searchQuery || searchQuery === "all") {
      delete this.searchFilters[inputFieldId];
    } else {
      this.searchFilters[inputFieldId] = searchQuery;
    }

    // filter based on input field id
    this.events = this.filterEvents?.filter((event) => {
      return Object.entries(this.searchFilters).every(([key, value]) => {
        switch (key) {
          case "Location":
            return event?.title.toLowerCase() === value;
          default:
            return true;
        }
      });
    });

    // update our clear button and the icons on the map.
    this.displayClearIcon(searchQuery, btnId);
    this.updateMarkers(this.map);
  }

  /**
   * Handles clearing an input field when a button is pressed.
   * @param inputFieldId Id for the input field we want to clear.
   * @param btnId Id for the button we are pressing.
   */
  handleClick(inputFieldId: InputIds, btnId: ButtonIds) {
    const searchInput = this.shadowRoot?.querySelector<HTMLInputElement>(
      `#search${inputFieldId}`
    );
    if (!searchInput || !this.map) return;

    searchInput.value = "";
    delete this.searchFilters[inputFieldId];
    this.events = this.filterEvents;
    this.displayClearIcon(searchInput.value, btnId);
    this.updateMarkers(this.map);
  }

  /**
   * Handles opening a popup from the sidebar.
   * @param id ID for the event we want to open.
   */
  // handlePopUp(id: string) {
  //   if (!this.map) return;
  //   const marker = this.markers[id];
  //   this.zoomOnClick(id);

  //   setTimeout(() => {
  //     marker.togglePopup();
  //   }, 1500);

  //   this.events
  //     ?.filter((event) => event._id !== id)
  //     .forEach((e) => {
  //       this.markers[e._id].getPopup().remove();
  //     });
  // }

  /**
   * Generates select options from the data passed into the function.
   * @param data Array of data to create select options from.
   * @returns HTML Select Option.
   */
  // renderSelectOptions(selectId: string, inputId: InputIds, data: SelectData) {
  //   if (data)
  //     return html`
  //       <select>
  //         <option value="All">Show Nearby</option>
  //         ${data?.map((item) => {
  //           return html` <option value=${item.name}>${item.name}</option> `;
  //         })}
  //       </select>
  //     `;

  //   // const gnlTrivia = isGame ? "GNL Trivia" : "";
  //   // return html`
  //   //   <select id=${selectId} @input=${() => this.handleSearch(inputId)}>
  //   //     <option value="All">All ${inputId}s</option>
  //   //     ${gnlTrivia
  //   //       ? html` <option value=${gnlTrivia}>${gnlTrivia}</option> `
  //   //       : ""}
  //   //     ${data.map((item) => {
  //   //       if (item.name === gnlTrivia) return;
  //   //       return html` <option value=${item.name}>${item.name}</option> `;
  //   //     })}
  //   //   </select>
  //   // `;
  // }

  handleFilterEvents(category: string) {
    if (!category || !this.map) return;

    this.events = this.filterEvents?.filter(
      (event) => event.category === category
    );

    // update our clear button and the icons on the map.
    this.updateMarkers(this.map);
  }

  renderFilters() {
    return html`
      <div>
        <label>View Nearby</label>
        <div class="input-container" style="grid-template-columns: 1fr;">
          <select
            @change=${(e: any) => this.handleFilterEvents(e.target.value)}
          >
            <option value="">Show Nearby</option>
            <option value="School">Schools</option>
            <option value="Restaurant">Restaurants</option>
            <option value="Grocery">Grocery Stores</option>
            <option value="Park">Parks</option>
            <option value="Medical">Medical</option>
            <option value="Shop">Shopping</option>
          </select>
        </div>
      </div>
    `;
  }

  render() {
    return html`
      <div class="container-grid">
        <div class="sidebar grid-03">
          <div class="grid-01">
            <div class="title">
              <h2>Around The Area</h2>
              <h3>${this.collection}</h3>
              <h5>${this.address}</h5>
            </div>
            <br /><br />
            <div class="filter">${this.renderFilters()}</div>
          </div>
        </div>
        <div id="map" class="grid-02"></div>
      </div>
      <style>
        ${mapCss}
      </style>
    `;
  }

  static styles = [
    styles,
    css`
      .container-grid {
        width: 100%;
        height: 80vh;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        grid-template-rows: repeat(6, 1fr);
        border-radius: 10px;
      }

      .grid-01 {
        grid-column: span 3 / span 3;
        padding-top: 10px;
      }

      .grid-02 {
        grid-column: span 2 / span 2;
        grid-row: span 4 / span 5;
        grid-row-start: 2;
        /* border-left: 0px solid var(--theme-black);
        border-top: 2px solid var(--theme-black);
        border-bottom: 2px solid var(--theme-black); */
      }

      .grid-03 {
        grid-row: span 4 / span 5;
        grid-column-start: 3;
        grid-row-start: 2;
        /* border-right: 2px solid var(--theme-black);
        border-top: 2px solid var(--theme-black);
        border-bottom: 2px solid var(--theme-black); */
      }

      #map {
        width: 100%;
        height: 100%;
        border-radius: 10px 0 0 10px;
      }

      .title {
        width: 100%;
        display: flex;
        align-items: center;
        flex-direction: column;
        justify-content: center;
        text-align: center;
      }

      .title h2,
      .title h3 {
        color: var(--theme-black);
        margin-bottom: 25px;
      }

      .title h2 {
        position: relative;
      }

      .sidebar {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        padding: 1em;
        border-radius: 0 10px 10px 0;
        background-color: var(--theme-white);
      }

      .filter {
        width: 100%;
        height: auto;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        justify-content: space-evenly;
        padding: 10px;
        margin-bottom: 10px;
      }

      .filter > div {
        max-width: 280px;
        width: 100%;
      }

      label {
        text-align: center;
        font-size: var(--font-size-md);
        color: var(--theme-black) !important;
        font-weight: 700;
        letter-spacing: 1px;
        display: block;
        margin: 0 auto;
      }

      .input-container {
        width: 100%;
        height: auto;
        border: 2px solid var(--theme-black);
        background-color: var(--theme-white);
        border-radius: 10px;
        display: grid;
        grid-template-columns: 1fr 0.1fr;
        align-items: center;
        padding: 0.3em;
      }

      .input-container input {
        height: 100%;
        outline: none;
        border: none;
        font-size: var(--font-size-base);
        background-color: transparent;
      }

      .input-container select {
        width: 100%;
        font-size: var(--font-size-base);
        outline: none;
        border: none;
      }

      .input-container button {
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        background-color: transparent;
        border: none;
        cursor: pointer;
        transition: all 250ms ease;
      }

      .input-container button svg {
        display: none;
      }

      .events {
        overflow-y: scroll;
        height: auto;
        width: 100%;
      }

      .events::-webkit-scrollbar {
        width: 5px;
      }

      .events::-webkit-scrollbar-track {
        background: transparent;
        border-radius: 10px;
      }

      .events::-webkit-scrollbar-thumb {
        background: #808080;
        border-radius: 10px;
      }

      .events::-webkit-scrollbar-thumb:hover {
        opacity: 0.5;
      }

      .card {
        width: 100%;
        padding: 3px;
        margin: 3px 0;
        border-top: 2px solid transparent;
        border-left: 2px solid var(--theme-white);
        border-right: 2px solid var(--theme-white);
        border-bottom: 2px solid var(--theme-black);
        cursor: pointer;
        transition: all 250ms ease;
      }

      .card:nth-last-child(1) {
        border-bottom: 2px solid var(--theme-white);
      }

      .card:hover {
        border: 2px solid var(--theme-black);
        border-radius: 10px;
        box-shadow: 0px 0px 5px rgba(0, 0, 0, 0.5);
      }

      /* Map Pin Styling */
      .clinics-marker,
      .location-marker {
        display: flex;
        justify-content: center;
        align-items: center;
        border-radius: 0.25rem;
      }

      /* Location Pins */
      .location-marker {
        text-decoration: none;
        width: auto;
        height: auto;
        text-align: center;
        flex-flow: column;
        display: flex;
        align-items: center;
        flex-direction: column;
        justify-content: space-between;
        gap: 5px;
        /*padding: 10px;*/
        cursor: pointer;
        transition: border-color 150ms, font-size 150ms;
      }

      .location-marker img {
        width: 25px;
        height: 38px;
      }

      .location-marker[md] {
        font-size: 14px;
        transition: border-color 150ms, font-size 150ms;
      }

      .location-marker[lg] {
        font-size: 16px;
        transition: border-color 150ms, font-size 150ms;
      }

      .location-marker:hover {
        border-color: var(--theme-black-bg);
        transition: 150ms border-color;
      }

      .location-marker[md]::after {
        bottom: -0.1525em;
      }

      .location-marker:hover::after {
        background-color: var(--theme-black-bg);
        transition: 150ms background-color;
      }

      .location-marker svg {
        fill: var(--theme-black);
        width: 1em;
        height: auto;
      }

      .location-marker > h3 {
        margin: 0;
        padding: 0.0952381em 0 0.02380953em;
        line-height: 1;
        font-size: var(--font-size-base);
        color: var(--theme-black);
        font-weight: 600;
        width: min-intrinsic;
        width: -webkit-min-content;
        width: -moz-min-content;
        width: min-content;
        display: table-caption;
        display: -ms-grid;
        -ms-grid-columns: min-content;
      }

      .location-marker.pediatric > h3 {
        padding: 0;
        margin-bottom: -0.06881em;
      }

      .location-marker > .pediatric-flag {
        background-color: var(--theme-tertiary);
        width: 102%;
        line-height: 1;
        font-weight: 600;
        font-size: 0.625em;
        padding: 0.4em;
        margin: 0 0 -0.07em;
        color: var(--theme-white);
      }

      .location-marker[md] > .pediatric-flag {
        margin: 0 0 -0.07em 0.05em;
      }

      .location-marker > h4 {
        line-height: 1;
        font-size: 0.75em;
        color: var(--theme-white);
        width: 103%;
        background-color: var(--theme-primary);
        padding: 0.6666667em 0.5em 0.5em;
        margin: 0 -0.03125em -0.04375em;
        border-bottom-left-radius: 0.25rem;
        border-bottom-right-radius: 0.25rem;
        transition: 150ms background-color;
      }

      .location-marker.pediatric > h4 {
        padding: 0.333333333em 0.25em 0.25em;
        margin-bottom: -0.0833333333em;
      }

      .location-marker:hover > h4 {
        background-color: var(--theme-black-bg);
        transition: 150ms background-color;
      }

      .location-marker > .in-line {
        line-height: 1;
        font-weight: 500;
        margin-bottom: 0.4285714286em;
        font-size: 0.875em;
      }

      .location-marker.pediatric > .in-line {
        margin-bottom: 0.142857143em;
      }
      h2,
      h3,
      h4,
      p,
      label {
        color: var(--theme-black);
        margin: 0;
      }

      a {
        color: var(--theme-primary);
      }

      a:focus-visible {
        outline: none;
      }

      /* Popup */
      .maplibregl-popup h4,
      .maplibregl-popup p {
        letter-spacing: 0.5px;
        text-align: left;
        line-height: 1.3;
        margin-bottom: 5px;
      }

      .maplibregl-popup p:last-of-type {
        margin-bottom: 0;
      }

      .maplibregl-popup-close-button {
        color: var(--theme-black);
        margin: 10px;
        font-size: 24px;
        z-index: 1000;
      }

      .maplibregl-popup-content {
        padding: 1rem;
        min-width: 275px;
        max-width: 300px;
        box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.8);
        border-radius: 10px;
      }

      .schedule-cta {
        line-height: 1.25;
        font-weight: 700;
      }

      .schedule-link {
        color: var(--theme-primary);
        transition: 150ms all;
      }

      .schedule-link:hover {
        color: var(--theme-quaternary);
        transition: 150ms all;
      }

      @media screen and (max-width: 768px) {
        .container-grid {
          grid-template-columns: 1fr;
          grid-template-rows: 1fr;
        }
        .grid-01,
        .grid-02,
        .grid-03 {
          grid-row: unset;
          grid-column: unset;
        }

        .grid-01 {
          order: 1;
        }

        .grid-02 {
          order: 3;
          border-left: 2px solid var(--theme-black);
          border-right: 2px solid var(--theme-black);
          border-bottom: 2px solid var(--theme-black);
          border-top: none;
        }

        .grid-03 {
          order: 2;
          border-bottom: none;
          border-left: 2px solid var(--theme-black);
          border-right: 2px solid var(--theme-black);
          border-top: 2px solid var(--theme-black);
        }

        #map {
          border-radius: 0 0 10px 10px;
          /* width: 400px; */
          height: 400px;
        }

        .sidebar {
          border-radius: 10px 10px 0 0;
          height: auto;
          max-height: 50vh;
        }
      }

      @media screen and (max-width: 425px) {
        .title h3 span {
          right: -5%;
          bottom: -40%;
        }
      }

      @media screen and (max-width: 375px) {
        .title h3 span {
          display: none;
        }
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "events-map": EventsMap;
  }
}
