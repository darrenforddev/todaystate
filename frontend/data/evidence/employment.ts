export interface EmploymentRecord {
  reportPeriod: string;
  releasedAt: string;

  nonfarmPayrolls: number;
  previousNonfarmPayrolls: number;

  unit: "thousands";
  mbieAssessment: string;
}

export const employmentHistory: EmploymentRecord[] = [
  {
    reportPeriod: "2026-06",
    releasedAt: "2026-07-02",

    nonfarmPayrolls: 57,
    previousNonfarmPayrolls: 129,

    unit: "thousands",

    mbieAssessment:
      "Payrolls increased by 57,000, so employment was still growing, but growth slowed sharply from the previous 129,000 gain. This weakening momentum is a macroeconomic headwind.",
  },
  {
    reportPeriod: "2026-11",
    releasedAt: "2026-12-04",
    nonfarmPayrolls: -6,
    previousNonfarmPayrolls: 144,
    unit: "thousands",
    mbieAssessment: "Payrolls were broadly flat in November after a revised October gain of 144,000.",
  },
];
