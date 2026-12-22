"use client";

import { SearchResultsPopulate } from "../../registry/bases/default/scenes/search-results-populate";

/** Typed by 1s at 40 characters a second, re-ranked by 3.1s; `holdSeconds={3.27}` wipes it across frame 108 of 120. */
export const SearchResultsPopulatePreview: React.FC = () => <SearchResultsPopulate charsPerSecond={40} holdSeconds={3.27} />;
