export const modes = ['text', 'photo'] as const;
export const inputLabels = { text: 'description', photo: 'photo' } as const;
export const labels = {
  missing: 'Enter a positive amount',
  edited: 'Edited amount',
  stated: 'Stated amount',
  estimated: 'Estimated amount',
  saving: 'Saving…',
  incomplete: 'A complete total needs an amount and estimated nutrition for each food.',
  analyze: 'Analyze',
  retry: 'Retry',
  analyzing: 'Analyzing',
  analysisFailed: 'Meal analysis did not finish. Check your connection and try again.',
  missingName: 'Enter a name for each food.',
  missingNutrition: 'Clarify the food name, then re-analyze to get a nutrition estimate.',
  correctionFailed: 'Could not update nutrition. Try re-analyzing again.',
  correctionPending: 'Re-analyzing changed foods…',
  quotaUnavailable: 'Could not load the daily analysis count.',
  saveFailed: 'Could not confirm the save. Retry to check it safely.',
} as const;
