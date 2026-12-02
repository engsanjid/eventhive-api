import { pool } from '../../config/db';
import { AppError } from '../../utils/app-error';
import { formatMoney } from '../../utils/sql';
import { CreateBookingInput } from './booking.schema';

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

const mapBookingRow = (row: BookingRow): BookingRow => ({
  ...row,
  total_price: formatMoney(row.total_price),
});

export const createBooking = async (
  userId: number,
  input: CreateBookingInput
): Promise<BookingRow> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const eventResult = await client.query<{
      id: number;
      date: Date;
      price: string;
      available_seats: number;
      organizer_id: number;
    }>(
      `SELECT id, date, price, available_seats, organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id]
    );
    const event = eventResult.rows[0];
    if (!event) throw new AppError(404, 'Event not found');
    if (event.organizer_id === userId) {
      throw new AppError(403, 'Organizers cannot book tickets for their own event');
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, 'Cannot book tickets for an event that has already passed');
    }
    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }

    const totalPrice = formatMoney(Number(event.price) * input.tickets_booked);
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [input.tickets_booked, event.id]
    );
    const bookingResult = await client.query<BookingRow>(
      `INSERT INTO bookings (
        event_id, attendee_id, tickets_booked, total_price,
        status, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, 'confirmed', NOW(), NOW())
      RETURNING id, event_id, attendee_id, tickets_booked,
        total_price, status, created_at, updated_at`,
      [event.id, userId, input.tickets_booked, totalPrice]
    );
    await client.query('COMMIT');
    return mapBookingRow(bookingResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const getUserBookings = async (userId: number): Promise<{
  id: number;
  event: { id: number; title: string; date: Date; location: string };
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
}[]> => {
  const result = await pool.query<{
    id: number;
    tickets_booked: number;
    total_price: string;
    status: 'confirmed' | 'cancelled';
    created_at: Date;
    event_id: number;
    event_title: string;
    event_date: Date;
    event_location: string;
  }>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
      e.id AS event_id, e.title AS event_title,
      e.date AS event_date, e.location AS event_location
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: formatMoney(row.total_price),
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBookingById = async (
  bookingId: number,
  userId: number
): Promise<BookingRow> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query<{
      id: number;
      event_id: number;
      attendee_id: number;
      tickets_booked: number;
      total_price: string;
      status: 'confirmed' | 'cancelled';
      created_at: Date;
      updated_at: Date;
      event_date: Date;
    }>(
      `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked,
        b.total_price, b.status, b.created_at, b.updated_at,
        e.date AS event_date
       FROM bookings b
       INNER JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b, e`,
      [bookingId]
    );
    const booking = result.rows[0];
    if (!booking) throw new AppError(404, 'Booking not found');
    if (booking.attendee_id !== userId) {
      throw new AppError(403, 'You are not allowed to cancel this booking');
    }
    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }
    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError(400, 'Cannot cancel a booking after the event date has passed');
    }

    await client.query(
      `UPDATE events
       SET available_seats = LEAST(total_seats, available_seats + $1),
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    const updated = await client.query<BookingRow>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked,
         total_price, status, created_at, updated_at`,
      [bookingId]
    );
    await client.query('COMMIT');
    return mapBookingRow(updated.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
