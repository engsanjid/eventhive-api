import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/app-error';
import { parsePositiveIntId } from '../../utils/sql';
import {
  createEvent,
  deleteEventById,
  getAllEvents,
  getEventById,
  updateEventById,
} from './event.service';

export const createEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    const event = await createEvent(req.user.id, req.body);
    res.status(201).json({ success: true, message: 'Event created successfully', data: event });
  } catch (err) {
    next(err);
  }
};

export const getAllEventsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const events = await getAllEvents(search);
    res.status(200).json({ success: true, message: 'Events retrieved successfully', data: events });
  } catch (err) {
    next(err);
  }
};

export const getEventByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const event = await getEventById(parsePositiveIntId(req.params.id, 'event id'));
    res.status(200).json({ success: true, message: 'Event retrieved successfully', data: event });
  } catch (err) {
    next(err);
  }
};

export const updateEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    const eventId = parsePositiveIntId(req.params.id, 'event id');
    const updated = await updateEventById(eventId, req.user.id, req.body);
    res.status(200).json({ success: true, message: 'Event updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    const eventId = parsePositiveIntId(req.params.id, 'event id');
    await deleteEventById(eventId, req.user.id);
    res.status(200).json({ success: true, message: 'Event deleted successfully', data: null });
  } catch (err) {
    next(err);
  }
};
