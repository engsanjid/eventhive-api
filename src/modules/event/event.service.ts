import { pool } from '../../config/db';
import { AppError } from '../../utils/app-error';
import { formatMoney } from '../../utils/sql';
import { CreateEventInput, UpdateEventInput } from './event.schema';

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

const mapEventRow = (row: EventRow): EventRow => ({
  ...row,
  price: formatMoney(row.price),
});

export const createEvent = async (
  organizerId: number,
  input: CreateEventInput
): Promise<EventRow> => {
  const result = await pool.query<EventRow>(
    `INSERT INTO events (
      title, description, category, date, location, total_seats,
      available_seats, price, organizer_id, created_at, updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
    RETURNING id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    [
      input.title,
      input.description,
      input.category,
      new Date(input.date).toISOString(),
      input.location,
      input.total_seats,
      input.total_seats,
      formatMoney(input.price),
      organizerId,
    ]
  );
  return mapEventRow(result.rows[0]);
};

export const getAllEvents = async (search?: string): Promise<EventRow[]> => {
  const trimmedSearch = search?.trim();
  if (trimmedSearch) {
    const result = await pool.query<EventRow>(
      `SELECT id, title, description, category, date, location,
        total_seats, available_seats, price, organizer_id, created_at, updated_at
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [`%${trimmedSearch}%`]
    );
    return result.rows.map(mapEventRow);
  }
  const result = await pool.query<EventRow>(
    `SELECT id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     ORDER BY created_at DESC, id DESC`
  );
  return result.rows.map(mapEventRow);
};

export const getEventById = async (eventId: number): Promise<EventRow & {
  organizer: { id: number; name: string; email: string };
}> => {
  const eventResult = await pool.query<EventRow>(
    `SELECT id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     WHERE id = $1`,
    [eventId]
  );
  const event = eventResult.rows[0];
  if (!event) throw new AppError(404, 'Event not found');

  const organizerResult = await pool.query<{ id: number; name: string; email: string }>(
    'SELECT id, name, email FROM users WHERE id = $1',
    [event.organizer_id]
  );
  const organizer = organizerResult.rows[0];
  if (!organizer) throw new AppError(404, 'Organizer not found');
  return { ...mapEventRow(event), organizer };
};

export const updateEventById = async (
  eventId: number,
  userId: number,
  input: UpdateEventInput
): Promise<EventRow> => {
  const existingResult = await pool.query<EventRow>(
    `SELECT id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     WHERE id = $1`,
    [eventId]
  );
  const existing = existingResult.rows[0];
  if (!existing) throw new AppError(404, 'Event not found');
  if (existing.organizer_id !== userId) {
    throw new AppError(403, 'You are not allowed to update this event');
  }

  const setClauses: string[] = [];
  const values: unknown[] = [];
  const add = (column: string, value: unknown) => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}`);
  };

  if (input.title !== undefined) add('title', input.title);
  if (input.description !== undefined) add('description', input.description);
  if (input.category !== undefined) add('category', input.category);
  if (input.date !== undefined) add('date', new Date(input.date).toISOString());
  if (input.location !== undefined) add('location', input.location);
  if (input.price !== undefined) add('price', formatMoney(input.price));

  if (input.total_seats !== undefined) {
    const soldResult = await pool.query<{ total_sold: string }>(
      `SELECT COALESCE(SUM(tickets_booked), 0)::text AS total_sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );
    const soldTickets = Number(soldResult.rows[0]?.total_sold ?? 0);
    const nextAvailableSeats = input.total_seats - soldTickets;
    if (nextAvailableSeats < 0) {
      throw new AppError(400, 'total_seats cannot be less than tickets already sold');
    }
    add('total_seats', input.total_seats);
    add('available_seats', nextAvailableSeats);
  }

  setClauses.push('updated_at = NOW()');
  values.push(eventId);
  const updatedResult = await pool.query<EventRow>(
    `UPDATE events
     SET ${setClauses.join(', ')}
     WHERE id = $${values.length}
     RETURNING id, title, description, category, date, location,
       total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    values
  );
  return mapEventRow(updatedResult.rows[0]);
};

export const deleteEventById = async (
  eventId: number,
  userId: number
): Promise<null> => {
  const existingResult = await pool.query<{ id: number; organizer_id: number }>(
    'SELECT id, organizer_id FROM events WHERE id = $1',
    [eventId]
  );
  const existing = existingResult.rows[0];
  if (!existing) throw new AppError(404, 'Event not found');
  if (existing.organizer_id !== userId) {
    throw new AppError(403, 'You are not allowed to delete this event');
  }

  const bookingsResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );
  if (Number(bookingsResult.rows[0]?.count ?? 0) > 0) {
    throw new AppError(400, 'Cannot delete event with confirmed bookings');
  }
  await pool.query('DELETE FROM events WHERE id = $1', [eventId]);
  return null;
};
