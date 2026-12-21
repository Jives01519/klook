export interface EmployeeLevel {
  level: string;
  perks: string[];
}

export const DEFAULT_EMPLOYEE_LEVELS: EmployeeLevel[] = [
  { level: 'Normal', perks: ['Normal users are assigned general usage access to data collection', 'Applicable to most data collection situations of light to medium level of usage involving the Products', 'Profits of 0.50% per Product - 45 products per set', 'No access to other premium features'] },
  { level: 'Silver', perks: ['Silver users are assigned general usage access to data collection', 'Applicable to most data collection situations of light to medium level of usage involving the Products', 'Profits of 0.75% per Product - 50 products per set', 'No access to other premium features'] },
  { level: 'Gold', perks: ['Gold users are assigned general usage access to data collection', 'Applicable to most data collection situations of light to medium level of usage involving the Products', 'Profits of 1.00% per Product - 55 products per set', 'No access to other premium features'] },
  { level: 'Platinum', perks: ['Platinum users are assigned general usage access to data collection', 'Applicable to most data collection situations of light to medium level of usage involving the Products', 'Profits of 1.25% per Product - 60 products per set', 'No access to other premium features'] },
  { level: 'Diamond', perks: ['Diamond users are assigned general usage access to data collection', 'Applicable to most data collection situations of light to medium level of usage involving the Products', 'Profits of 1.50% per Product - 65 products per set', 'No access to other premium features'] },
];
