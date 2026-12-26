// Requests per second for hours 00:00 to 23:00
export const TEMPLATES = {
  'college-erp': { label: 'College ERP', traffic: [5,5,5,5,5,10,20,60,180,320,380,350,220,260,340,300,200,120,90,110,130,80,30,10] },
  'food-delivery': { label: 'Food delivery', traffic: [40,20,10,10,10,15,30,60,90,100,140,260,420,380,200,140,150,220,340,480,520,400,220,100] },
  steady: { label: 'Steady', traffic: Array(24).fill(120) },
};
