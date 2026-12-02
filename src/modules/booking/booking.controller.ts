import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/app-error';
import { parsePositiveIntId } from '../../utils/sql';
import { cancelBookingById, createBooking, getUserBookings } from './booking.service';

export const createBookingController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    const booking = await createBooking(req.user.id, req.body);
    res.status(201).json({ success: true, message: 'Tickets booked successfully', data: booking });
  } catch (err) {
    next(err);
  }
};

export const getUserBookingsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    const bookings = await getUserBookings(req.user.id);
    res.status(200).json({ success: true, message: 'Bookings retrieved successfully', data: bookings });
  } catch (err) {
    next(err);
  }
};

export const cancelBookingController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    const bookingId = parsePositiveIntId(req.params.id, 'booking id');
    const cancelled = await cancelBookingById(bookingId, req.user.id);
    res.status(200).json({ success: true, message: 'Booking cancelled successfully', data: cancelled });
  } catch (err) {
    next(err);
  }
};
