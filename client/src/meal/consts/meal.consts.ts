export const labels = {
  missing: 'Enter a positive amount',
  clarify: 'Check this ingredient',
  incomplete: 'A complete total needs an amount and estimated nutrition for each food.',
  analysisFailed: 'Meal analysis did not finish. Check your connection and try again.',
  missingName: 'Enter a name for each food.',
  missingNutrition: 'Clarify the food name, then re-analyze to get a nutrition estimate.',
  correctionFailed: 'Could not update nutrition. Try re-analyzing again.',
  correctionPending: 'Re-analyzing changed foods…',
  quotaUnavailable: 'Could not load the daily analysis count.',
  quotaReached: 'Daily analysis limit reached.',
  saveFailed: 'Could not confirm the save. Retry to check it safely.',
  retryDetails: 'Retry checks the original submission. Any edits you make now stay in the draft.',
} as const;
