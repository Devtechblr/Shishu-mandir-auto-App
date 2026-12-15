import { Driver } from '../types';

// the Excel library downloads only when someone exports
export async function exportDriversToExcel(drivers: Driver[], fileName = 'shishu-mandir-drivers.xlsx') {
  const XLSX = await import('xlsx');
  const rows = drivers.map((d) => ({
    'Driver ID': d.id,
    'Full Name': d.fullName,
    'Phone Number': d.phone,
    Email: d.email,
    'Auto Reg. No.': d.autoRegistrationNumber,
    'Driving Licence': d.licenceNumber,
    'Licence Expiry': d.licenceExpiry,
    'Experience (Yrs)': d.yearsOfExperience,
    'Driver Status': d.status,
    'Verification Status': d.verificationStatus,
    'Joined Date': d.joinedDate,
    'Total Rides': d.totalRides,
    Rating: d.rating,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Drivers');
  XLSX.writeFile(workbook, fileName);
}
