/**
 * Critical Appointment Scheduling Engine
 * Timezone: Asia/Kolkata
 */

/**
 * Converts "HH:MM" string to minutes from midnight
 */
export function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + (minutes || 0);
}

/**
 * Converts minutes from midnight to "HH:MM" string
 */
export function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Formats "HH:MM" 24-hr time to 12-hr display (e.g., "11:30 AM")
 */
export function formatTime12Hour(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayHours = h % 12 || 12;
  return `${displayHours}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Calculates end time based on start time and service duration (in minutes)
 */
export function calculateEndTime(startTime, durationMinutes) {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = startMinutes + durationMinutes;
  return minutesToTime(endMinutes);
}

/**
 * Checks if two time intervals overlap: [startA, endA) and [startB, endB)
 */
export function doIntervalsOverlap(startA, endA, startB, endB) {
  const aStart = timeToMinutes(startA);
  const aEnd = timeToMinutes(endA);
  const bStart = timeToMinutes(startB);
  const bEnd = timeToMinutes(endB);

  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

/**
 * Checks if a staff member is available on a specific date and time slot for a given service duration
 */
export function checkStaffSlotAvailability({
  staff,
  service,
  dateStr, // YYYY-MM-DD
  startTime,
  existingAppointments,
  settings,
  ignoreAppointmentId = null
}) {
  if (!staff || !staff.isActive) {
    return { available: false, reason: 'Staff member is inactive or not found' };
  }

  // 1. Verify staff is assigned to provide this service
  if (service && staff.assignedServiceIds && !staff.assignedServiceIds.includes(service.id)) {
    return { available: false, reason: 'Staff is not eligible for this service' };
  }

  // 2. Check if date is a holiday for this staff
  if (staff.holidays && staff.holidays.includes(dateStr)) {
    return { available: false, reason: 'Staff is on scheduled leave/holiday' };
  }

  // 3. Check weekly off
  const dateObj = new Date(dateStr);
  const dayOfWeek = dateObj.getDay(); // 0 is Sunday, 1 is Monday...
  if (staff.weeklyOff !== undefined && staff.weeklyOff === dayOfWeek) {
    return { available: false, reason: 'Staff weekly day off' };
  }

  const duration = service ? service.duration : 60;
  const buffer = (service && service.bufferTime) ? service.bufferTime : 0;
  const totalOccupiedMinutes = duration + buffer;
  const slotStartMins = timeToMinutes(startTime);
  const slotEndMins = slotStartMins + duration;
  const slotEndTime = minutesToTime(slotEndMins);

  // 4. Check staff working hours
  const staffStartMins = timeToMinutes(staff.workingHours?.start || '10:00');
  const staffEndMins = timeToMinutes(staff.workingHours?.end || '19:00');

  if (slotStartMins < staffStartMins || slotEndMins > staffEndMins) {
    return { available: false, reason: 'Outside staff working hours' };
  }

  // 5. Check staff break schedule
  if (staff.breakSchedule && staff.breakSchedule.start && staff.breakSchedule.end) {
    const breakStart = staff.breakSchedule.start;
    const breakEnd = staff.breakSchedule.end;
    if (doIntervalsOverlap(startTime, slotEndTime, breakStart, breakEnd)) {
      return { available: false, reason: 'Collides with staff break schedule' };
    }
  }

  // 6. Check existing appointments on the same date for the same staff member
  const staffBookings = existingAppointments.filter(apt => {
    if (ignoreAppointmentId && apt.id === ignoreAppointmentId) return false;
    return (
      apt.staffId === staff.id &&
      apt.date === dateStr &&
      apt.status !== 'cancelled'
    );
  });

  for (const apt of staffBookings) {
    // Check overlap with existing appointment (considering appointment duration and buffer)
    const aptDuration = apt.serviceDuration || 60;
    const aptEndWithBuffer = calculateEndTime(apt.startTime, aptDuration);

    if (doIntervalsOverlap(startTime, slotEndTime, apt.startTime, aptEndWithBuffer)) {
      return {
        available: false,
        reason: `Overlaps with existing appointment (${apt.startTime} - ${apt.endTime})`
      };
    }
  }

  // 7. Exclude past times if booking for today (Asia/Kolkata)
  const now = new Date();
  const todayDateStr = now.toISOString().split('T')[0];
  if (dateStr === todayDateStr) {
    const currentMins = now.getHours() * 60 + now.getMinutes();
    // Allow at least 15 min buffer from right now
    if (slotStartMins < currentMins + 15) {
      return { available: false, reason: 'Time slot is in the past' };
    }
  }

  return { available: true, endTime: slotEndTime };
}

/**
 * Generates all time slots for a given date, service, and staff member (or any staff)
 * includeBooked = true ensures booked/unavailable slots are returned with isAvailable: false
 * so the UI can change their color and disable selection.
 */
export function generateAvailableSlots({
  service,
  staffId = null, // null or 'any' means any available staff
  dateStr,
  allStaff,
  existingAppointments,
  settings,
  includeBooked = true
}) {
  if (!service || !dateStr) return [];

  const interval = settings?.slotIntervalMinutes || 15;
  const salonOpen = timeToMinutes(settings?.openingTime || '10:00');
  const salonClose = timeToMinutes(settings?.closingTime || '21:00');

  // Filter eligible staff for this service
  let eligibleStaff = allStaff.filter(s => s.isActive && s.assignedServiceIds?.includes(service.id));
  if (staffId && staffId !== 'any') {
    eligibleStaff = eligibleStaff.filter(s => s.id === staffId);
  }

  if (eligibleStaff.length === 0) {
    return [];
  }

  const slots = [];
  const duration = service.duration;

  for (let mins = salonOpen; mins + duration <= salonClose; mins += interval) {
    const startTime = minutesToTime(mins);
    const endTime = minutesToTime(mins + duration);

    // Find all staff who are free for this slot
    const freeStaffForSlot = [];
    let bookedStaffNames = [];
    let isPast = false;
    let isBreak = false;
    let failureReason = 'Booked';

    for (const staff of eligibleStaff) {
      const avail = checkStaffSlotAvailability({
        staff,
        service,
        dateStr,
        startTime,
        existingAppointments,
        settings
      });

      if (avail.available) {
        freeStaffForSlot.push(staff);
      } else {
        if (avail.reason && avail.reason.toLowerCase().includes('past')) {
          isPast = true;
          failureReason = 'Past Time';
        } else if (avail.reason && avail.reason.toLowerCase().includes('break')) {
          isBreak = true;
          failureReason = 'Staff Break';
        } else if (avail.reason && avail.reason.toLowerCase().includes('overlap')) {
          bookedStaffNames.push(staff.name);
          failureReason = 'Booked';
        } else {
          failureReason = avail.reason || 'Unavailable';
        }
      }
    }

    const isAvailable = freeStaffForSlot.length > 0;

    let finalReason = 'Available';
    if (!isAvailable) {
      if (isPast) {
        finalReason = 'Past Time';
      } else if (bookedStaffNames.length > 0) {
        finalReason = `Booked (${bookedStaffNames[0]})`;
      } else if (isBreak) {
        finalReason = 'Staff Break';
      } else {
        finalReason = failureReason;
      }
    }

    if (isAvailable || includeBooked) {
      slots.push({
        time: startTime,
        endTime,
        formattedTime: formatTime12Hour(startTime),
        formattedEndTime: formatTime12Hour(endTime),
        isAvailable,
        reason: finalReason,
        availableStaffCount: freeStaffForSlot.length,
        staffList: freeStaffForSlot,
        recommendedStaff: freeStaffForSlot[0] || null
      });
    }
  }

  return slots;
}
