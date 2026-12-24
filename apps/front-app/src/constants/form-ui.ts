/** Shared form control + focus utilities for contact and future forms. */

const FOCUS_RING_OUTLINE =
  "focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2";

const FORM_FIELD_TRANSITION =
  "transition-[border-color,box-shadow,color,background-color] duration-200 ease-out";

export const FORM_SELECT_CLASS = `w-full px-4 py-3 text-base font-sans text-foreground bg-background border border-quaternary rounded-lg ${FORM_FIELD_TRANSITION} cursor-pointer appearance-none pr-10 bg-no-repeat bg-position-[right_1rem_center] ${FOCUS_RING_OUTLINE}`;

export const FORM_INPUT_CLASS = `w-full px-4 py-3 text-base font-sans text-foreground bg-background border border-quaternary rounded-lg ${FORM_FIELD_TRANSITION} placeholder:text-foreground-secondary ${FOCUS_RING_OUTLINE}`;

export const FORM_TEXTAREA_CLASS = `w-full px-4 py-3 text-base font-sans text-foreground bg-background border border-quaternary rounded-lg ${FORM_FIELD_TRANSITION} placeholder:text-foreground-secondary resize-y min-h-[120px] ${FOCUS_RING_OUTLINE}`;

export const FORM_SUBMIT_CLASS = `w-full px-6 py-3.5 text-base font-medium font-sans text-background bg-foreground border-none rounded-full cursor-pointer transition-[transform,opacity] duration-200 ease-out mt-2 hover:opacity-90 active:scale-[0.98] motion-reduce:active:scale-100 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 ${FOCUS_RING_OUTLINE}`;

export const FORM_LEGAL_LINK_CLASS =
  "text-primary underline underline-offset-2 transition-colors duration-200 ease-out hover:text-accent focus-visible:text-accent";
