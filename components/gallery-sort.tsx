"use client";

import { ArrowDownUp, ChevronDown } from "lucide-react";
import { useId } from "react";
import { galleryFilterActions, useGalleryFilters } from "@/components/gallery-filters";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "recent", label: "Newest" },
  { value: "az", label: "A–Z" },
] as const;

/** One quiet picker: the icon and the current order, the native list for the options. */
export function GallerySort() {
  const id = useId();
  const { sort } = useGalleryFilters();
  return (
    <div className="collection-sort">
      <label className="sr-only" htmlFor={id}>
        Sort components
      </label>
      <ArrowDownUp size={14} aria-hidden="true" />
      <select
        id={id}
        value={sort}
        onChange={(event) =>
          galleryFilterActions.update({
            sort: event.target.value === "featured" ? null : event.target.value,
          })
        }
      >
        {SORTS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={13} aria-hidden="true" />
    </div>
  );
}
