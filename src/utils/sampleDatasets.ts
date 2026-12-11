import * as XLSX from 'xlsx';

export const SAMPLE_CHURN_CSV = `customer_id,signup_date,region,plan_tier,tenure_months,monthly_charges,support_tickets_90d,avg_weekly_hours,auto_renew,churned,account_status
CUS-1001,2024-01-14,North America,Enterprise,24,299.00,1,18.4,true,No,Active
CUS-1002,2024-03-22,Europe,Pro,11,99.00,4,6.2,false,Yes,Active
CUS-1003,2023-11-05,North America,Starter,28,39.00,0,12.1,true,No,Active
CUS-1004,2024-07-19,Asia Pacific,Pro,6,99.00,7,2.4,false,Yes,Active
CUS-1005,2024-02-09,Europe,Enterprise,19,299.00,2,21.0,true,No,Active
CUS-1006,2024-08-30,North America,Starter,4,39.00,6,1.8,false,Yes,Active
CUS-1007,2023-09-12,Asia Pacific,Pro,30,109.00,1,15.6,true,No,Active
CUS-1008,2024-06-03,Latin America,Pro,8,99.00,,4.9,false,Yes,Active
CUS-1009,2024-04-17,North America,Enterprise,15,349.00,0,24.5,true,No,Active
CUS-1010,2024-09-28,Europe,Starter,2,39.00,5,1.2,false,Yes,Active
CUS-1011,2023-12-01,North America,Pro,26,99.00,1,14.2,true,No,Active
CUS-1012,2024-05-11,Asia Pacific,Enterprise,14,299.00,2,19.7,true,No,Active
CUS-1013,2024-10-02,Europe,Starter,2,39.00,8,0.9,false,Yes,Active
CUS-1014,2024-01-29,North America,Pro,23,119.00,2,13.5,true,No,Active
CUS-1015,2024-07-04,Latin America,Starter,6,,4,3.7,false,Yes,Active
CUS-1016,2023-08-18,Europe,Enterprise,31,499.00,0,28.1,true,No,Active
CUS-1017,2024-03-08,North America,Pro,17,99.00,3,9.4,true,No,Active
CUS-1018,2024-08-14,Asia Pacific,Starter,5,39.00,6,2.1,false,Yes,Active
CUS-1019,2024-02-25,North America,Enterprise,21,299.00,1,20.3,true,No,Active
CUS-1020,2024-09-09,Europe,Pro,3,99.00,9,1.5,false,Yes,Active
CUS-1021,2024-04-02,North America,Starter,16,49.00,1,11.0,true,No,Active
CUS-1022,2024-06-21,Asia Pacific,Pro,9,99.00,5,3.8,false,Yes,Active
CUS-1023,2023-10-15,Europe,Enterprise,29,890.00,0,34.2,true,No,Active
CUS-1024,2024-05-27,North America,Pro,12,99.00,2,10.8,true,No,Active
CUS-1024,2024-05-27,North America,Pro,12,99.00,2,10.8,true,No,Active
CUS-1025,2024-07-30,Latin America,Starter,5,39.00,,2.9,false,Yes,Active`;

export function createSampleMultiSheetWorkbook(): ArrayBuffer {
  const wb = XLSX.utils.book_new();

  const salesRows = [
    { order_id: 'ORD-501', order_date: '2025-01-05', region: 'West', category: 'Analytics', units: 4, unit_price: 240, discount_pct: 0.05, net_revenue: 912, returned: 'No' },
    { order_id: 'ORD-502', order_date: '2025-01-09', region: 'East', category: 'Storage', units: 12, unit_price: 85, discount_pct: 0.1, net_revenue: 918, returned: 'No' },
    { order_id: 'ORD-503', order_date: '2025-01-12', region: 'Central', category: 'Compute', units: 2, unit_price: 620, discount_pct: 0.0, net_revenue: 1240, returned: 'No' },
    { order_id: 'ORD-504', order_date: '2025-01-16', region: 'West', category: 'Storage', units: 8, unit_price: 85, discount_pct: 0.15, net_revenue: 578, returned: 'Yes' },
    { order_id: 'ORD-505', order_date: '2025-01-21', region: 'South', category: 'Analytics', units: 6, unit_price: 240, discount_pct: 0.05, net_revenue: 1368, returned: 'No' },
    { order_id: 'ORD-506', order_date: '2025-01-24', region: 'East', category: 'Compute', units: 15, unit_price: 620, discount_pct: 0.2, net_revenue: 7440, returned: 'No' },
    { order_id: 'ORD-507', order_date: '2025-01-29', region: 'West', category: 'Security', units: 5, unit_price: 310, discount_pct: 0.0, net_revenue: 1550, returned: 'No' },
    { order_id: 'ORD-508', order_date: '2025-02-02', region: 'Central', category: 'Analytics', units: 3, unit_price: 240, discount_pct: 0.1, net_revenue: 648, returned: 'Yes' },
    { order_id: 'ORD-509', order_date: '2025-02-06', region: 'South', category: 'Security', units: 7, unit_price: 310, discount_pct: 0.05, net_revenue: 2061.5, returned: 'No' },
    { order_id: 'ORD-510', order_date: '2025-02-11', region: 'East', category: 'Storage', units: 10, unit_price: 85, discount_pct: null, net_revenue: 850, returned: 'No' },
    { order_id: 'ORD-511', order_date: '2025-02-15', region: 'West', category: 'Compute', units: 1, unit_price: 620, discount_pct: 0.0, net_revenue: 620, returned: 'No' },
    { order_id: 'ORD-512', order_date: '2025-02-19', region: 'South', category: 'Analytics', units: 9, unit_price: 240, discount_pct: 0.15, net_revenue: 1836, returned: 'No' },
  ];

  const marketingRows = [
    { campaign_id: 'CMP-10', channel: 'Search', spend_usd: 4200, impressions: 145000, clicks: 4350, conversions: 215, cac_usd: 19.53 },
    { campaign_id: 'CMP-11', channel: 'LinkedIn', spend_usd: 6800, impressions: 92000, clicks: 1840, conversions: 148, cac_usd: 45.95 },
    { campaign_id: 'CMP-12', channel: 'Webinar', spend_usd: 2500, impressions: 28000, clicks: 1120, conversions: 162, cac_usd: 15.43 },
    { campaign_id: 'CMP-13', channel: 'Search', spend_usd: 5100, impressions: 168000, clicks: 4920, conversions: 241, cac_usd: 21.16 },
    { campaign_id: 'CMP-14', channel: 'Display', spend_usd: 3400, impressions: 260000, clicks: 1950, conversions: 42, cac_usd: 80.95 },
    { campaign_id: 'CMP-15', channel: 'Newsletter', spend_usd: 1800, impressions: 54000, clicks: 2430, conversions: 134, cac_usd: 13.43 },
    { campaign_id: 'CMP-16', channel: 'LinkedIn', spend_usd: 7200, impressions: 101000, clicks: 2020, conversions: 165, cac_usd: 43.64 },
    { campaign_id: 'CMP-17', channel: 'Webinar', spend_usd: 2900, impressions: 33000, clicks: 1380, conversions: 189, cac_usd: 15.34 },
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(salesRows), 'Sales_Orders');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(marketingRows), 'Marketing_Campaigns');

  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}
