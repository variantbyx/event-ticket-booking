import { useEffect, useState } from 'react';
import api from '../api/client';

export default function MyBookingsPage() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [banner, setBanner] = useState({ type: '', text: '' });

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/bookings/me');
            setBookings(data.bookings);
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Failed to load bookings',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        const loadBookings = async () => {
            try {
                const { data } = await api.get('/bookings/me');
                if (!cancelled) {
                    setBookings(data.bookings);
                }
            } catch (err) {
                if (!cancelled) {
                    setBanner({
                        type: 'error',
                        text: err.response?.data?.error || 'Failed to load bookings',
                    });
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };
        loadBookings();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleCancel = async (bookingId) => {
        if (!window.confirm('Are you sure you want to cancel this booking?')) {
            return;
        }
        setBanner({ type: '', text: '' });
        try {
            await api.post(`/bookings/${bookingId}/cancel`);
            setBanner({
                type: 'success',
                text: 'Booking cancelled and seats restored.',
            });
            fetchBookings();
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Cancellation failed',
            });
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
                <p className="text-sm text-slate-500">
                    View your ticket reservations and cancel upcoming bookings before start time.
                </p>
            </div>

            {banner.text && (
                <div
                    className={`p-3 rounded-lg text-sm border ${banner.type === 'error'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                >
                    {banner.text}
                </div>
            )}

            {loading ? (
                <p className="text-sm text-slate-500">Loading your bookings...</p>
            ) : bookings.length === 0 ? (
                <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-slate-500">
                    You haven&apos;t booked any tickets yet.
                </div>
            ) : (
                <div className="space-y-4">
                    {bookings.map((b) => {
                        const eventStarted = b.event
                            ? new Date(b.event.dateTime) <= new Date()
                            : true;
                        const canCancel = b.status === 'confirmed' && !eventStarted;

                        return (
                            <div
                                key={b._id}
                                className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-lg font-bold text-slate-900">
                                            {b.event?.name || 'Event Unavailable'}
                                        </h2>
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${b.status === 'confirmed'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-slate-100 text-slate-600'
                                                }`}
                                        >
                                            {b.status}
                                        </span>
                                    </div>
                                    {b.event && (
                                        <p className="text-sm text-slate-600">
                                            {b.event.venue} •{' '}
                                            {new Date(b.event.dateTime).toLocaleString('en-IN', {
                                                dateStyle: 'medium',
                                                timeStyle: 'short',
                                            })}
                                        </p>
                                    )}
                                    <p className="text-xs text-slate-500">
                                        Tickets: <strong className="text-slate-800">{b.tickets}</strong> •
                                        Total Paid:{' '}
                                        <strong className="text-slate-800">
                                            ₹{b.totalPrice.toLocaleString('en-IN')}
                                        </strong>{' '}
                                        • Booked on{' '}
                                        {new Date(b.bookedAt).toLocaleDateString('en-IN')}
                                    </p>
                                </div>

                                {canCancel && (
                                    <button
                                        onClick={() => handleCancel(b._id)}
                                        className="px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 text-sm font-medium rounded-lg transition"
                                    >
                                        Cancel Booking
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}