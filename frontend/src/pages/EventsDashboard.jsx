import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';

const toLocalDateTimeInput = (isoString) => {
    const date = new Date(isoString);
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const emptyEventForm = {
    eventCode: '',
    name: '',
    venue: '',
    category: 'concert',
    dateTime: '',
    ticketPrice: '',
    seatsAvailable: '',
};

export default function EventsDashboard() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [banner, setBanner] = useState({ type: '', text: '' });

    // Search filters
    const [filters, setFilters] = useState({
        name: '',
        venue: '',
        category: '',
        startDate: '',
        endDate: '',
        minPrice: '',
        maxPrice: '',
    });

    // Ticket selection per event ID
    const [ticketInputs, setTicketInputs] = useState({});

    // Admin: Add seats input per event ID
    const [seatInputs, setSeatInputs] = useState({});

    // Admin: Create / Edit modal state
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [eventForm, setEventForm] = useState(emptyEventForm);
    const [modalError, setModalError] = useState('');

    const fetchEvents = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/events');
            setEvents(data.events);
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Failed to load events',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        const loadEvents = async () => {
            try {
                const { data } = await api.get('/events');
                if (!cancelled) {
                    setEvents(data.events);
                }
            } catch (err) {
                if (!cancelled) {
                    setBanner({
                        type: 'error',
                        text: err.response?.data?.error || 'Failed to load events',
                    });
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };
        loadEvents();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        setBanner({ type: '', text: '' });
        setLoading(true);
        try {
            const params = {};
            Object.entries(filters).forEach(([key, val]) => {
                if (val !== '') {
                    params[key] =
                        key === 'startDate' || key === 'endDate'
                            ? new Date(val).toISOString()
                            : val;
                }
            });
            const { data } = await api.get('/events/search', { params });
            setEvents(data.events);
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Search failed',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleResetFilters = () => {
        setFilters({
            name: '',
            venue: '',
            category: '',
            startDate: '',
            endDate: '',
            minPrice: '',
            maxPrice: '',
        });
        setBanner({ type: '', text: '' });
        fetchEvents();
    };

    const handleBook = async (eventId) => {
        const count = Number(ticketInputs[eventId] || 1);
        setBanner({ type: '', text: '' });
        try {
            await api.post(`/events/${eventId}/book`, { tickets: count });
            setBanner({
                type: 'success',
                text: `Booked ${count} ticket${count > 1 ? 's' : ''} successfully!`,
            });
            setTicketInputs((prev) => ({ ...prev, [eventId]: 1 }));
            fetchEvents();
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Booking failed',
            });
            fetchEvents();
        }
    };

    const handleAddSeats = async (eventId) => {
        const seats = Number(seatInputs[eventId] || 0);
        setBanner({ type: '', text: '' });
        try {
            await api.post(`/events/${eventId}/add-seats`, { seats });
            setBanner({ type: 'success', text: `Added ${seats} seats.` });
            setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
            fetchEvents();
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Failed to add seats',
            });
        }
    };

    const openCreateModal = () => {
        setEditingId(null);
        setEventForm(emptyEventForm);
        setModalError('');
        setShowModal(true);
    };

    const openEditModal = (ev) => {
        setEditingId(ev._id);
        setModalError('');
        setEventForm({
            eventCode: ev.eventCode,
            name: ev.name,
            venue: ev.venue,
            category: ev.category,
            dateTime: toLocalDateTimeInput(ev.dateTime),
            ticketPrice: String(ev.ticketPrice),
            seatsAvailable: String(ev.seatsAvailable),
        });
        setShowModal(true);
    };

    const handleSaveEvent = async (e) => {
        e.preventDefault();
        setModalError('');
        setBanner({ type: '', text: '' });

        const selectedDate = new Date(eventForm.dateTime);
        if (Number.isNaN(selectedDate.getTime()) || selectedDate <= new Date()) {
            setModalError('Event date and time must be in the future to appear as an upcoming event.');
            return;
        }

        const payload = {
            eventCode: eventForm.eventCode,
            name: eventForm.name,
            venue: eventForm.venue,
            category: eventForm.category,
            dateTime: selectedDate.toISOString(),
            ticketPrice: Number(eventForm.ticketPrice),
            seatsAvailable: Number(eventForm.seatsAvailable),
        };

        try {
            if (editingId) {
                await api.put(`/events/${editingId}`, payload);
                setBanner({ type: 'success', text: 'Event updated successfully.' });
            } else {
                await api.post('/events', payload);
                setBanner({ type: 'success', text: 'Event created successfully.' });
            }
            setShowModal(false);
            fetchEvents();
        } catch (err) {
            setModalError(err.response?.data?.error || 'Failed to save event');
        }
    };

    const handleDeleteEvent = async (eventId) => {
        if (!window.confirm('Are you sure you want to delete this event?')) {
            return;
        }
        setBanner({ type: '', text: '' });
        try {
            await api.delete(`/events/${eventId}`);
            setBanner({ type: 'success', text: 'Event deleted.' });
            fetchEvents();
        } catch (err) {
            setBanner({
                type: 'error',
                text: err.response?.data?.error || 'Failed to delete event',
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
                    <p className="text-sm text-slate-500">
                        Browse, filter, and reserve tickets for upcoming live events.
                    </p>
                </div>
                {isAdmin && (
                    <button
                        onClick={openCreateModal}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-sm"
                    >
                        + Create Event
                    </button>
                )}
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

            {/* Search & Filter Bar */}
            <form
                onSubmit={handleSearch}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
                <input
                    type="text"
                    placeholder="Event name..."
                    value={filters.name}
                    onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                    type="text"
                    placeholder="Venue..."
                    value={filters.venue}
                    onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <select
                    value={filters.category}
                    onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                    <option value="">All Categories</option>
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                </select>
                <div className="flex gap-2">
                    <input
                        type="number"
                        min="0"
                        placeholder="Min ₹"
                        value={filters.minPrice}
                        onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                        className="w-1/2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                        type="number"
                        min="0"
                        placeholder="Max ₹"
                        value={filters.maxPrice}
                        onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                        className="w-1/2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                </div>
                <input
                    type="datetime-local"
                    title="Start Date"
                    value={filters.startDate}
                    onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                    type="datetime-local"
                    title="End Date"
                    value={filters.endDate}
                    onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <div className="sm:col-span-2 flex gap-2 justify-end">
                    <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-4 py-2 border border-slate-300 text-slate-700 text-sm rounded-lg hover:bg-slate-50"
                    >
                        Reset
                    </button>
                    <button
                        type="submit"
                        className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                    >
                        Search Events
                    </button>
                </div>
            </form>

            {/* Event Cards Grid */}
            {loading ? (
                <p className="text-slate-500 text-sm">Loading upcoming events...</p>
            ) : events.length === 0 ? (
                <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-slate-500">
                    No upcoming events match your criteria.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {events.map((ev) => {
                        const isSoldOut = ev.seatsAvailable <= 0;
                        const isPast = new Date(ev.dateTime) <= new Date();
                        const disabled = isSoldOut || isPast;
                        const ticketCount =
                            ticketInputs[ev._id] === undefined
                                ? 1
                                : Number(ticketInputs[ev._id]) || 0;

                        return (
                            <div
                                key={ev._id}
                                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-4"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold uppercase">
                                            {ev.category}
                                        </span>
                                        <span className="font-mono text-slate-400">{ev.eventCode}</span>
                                    </div>
                                    <h2 className="text-lg font-bold text-slate-900">{ev.name}</h2>
                                    <p className="text-sm text-slate-600">{ev.venue}</p>
                                    <p className="text-xs text-slate-500">
                                        {new Date(ev.dateTime).toLocaleString('en-IN', {
                                            dateStyle: 'medium',
                                            timeStyle: 'short',
                                        })}
                                    </p>
                                </div>

                                <div className="pt-3 border-t border-slate-100 space-y-3">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-bold text-slate-900">
                                            ₹{ev.ticketPrice.toLocaleString('en-IN')} / ticket
                                        </span>
                                        <span
                                            className={`font-medium ${isSoldOut ? 'text-red-600' : 'text-emerald-600'
                                                }`}
                                        >
                                            {isSoldOut ? 'Sold Out' : `${ev.seatsAvailable} seats left`}
                                        </span>
                                    </div>

                                    {/* Ticket Booking Control */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min="1"
                                                max={ev.seatsAvailable}
                                                step="1"
                                                disabled={disabled}
                                                value={ticketInputs[ev._id] ?? 1}
                                                onChange={(e) => {
                                                    const raw = e.target.value;
                                                    if (raw === '') {
                                                        setTicketInputs({
                                                            ...ticketInputs,
                                                            [ev._id]: '',
                                                        });
                                                        return;
                                                    }
                                                    const parsed = Math.floor(Number(raw));
                                                    if (!Number.isNaN(parsed)) {
                                                        const clamped = Math.max(
                                                            1,
                                                            Math.min(ev.seatsAvailable, parsed)
                                                        );
                                                        setTicketInputs({
                                                            ...ticketInputs,
                                                            [ev._id]: clamped,
                                                        });
                                                    }
                                                }}
                                                className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm disabled:bg-slate-100"
                                            />
                                            <button
                                                disabled={disabled}
                                                onClick={() => handleBook(ev._id)}
                                                className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition disabled:bg-slate-300 disabled:cursor-not-allowed"
                                            >
                                                {isSoldOut ? 'Sold Out' : isPast ? 'Ended' : 'Book Tickets'}
                                            </button>
                                        </div>
                                        {!disabled && (
                                            <p className="text-xs text-slate-500">
                                                Total:{' '}
                                                <span className="font-semibold text-slate-800">
                                                    ₹{(ticketCount * ev.ticketPrice).toLocaleString('en-IN')}
                                                </span>
                                            </p>
                                        )}
                                    </div>

                                    {/* Admin Controls */}
                                    {isAdmin && (
                                        <div className="pt-3 border-t border-dashed border-slate-200 space-y-2">
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    placeholder="+ Seats"
                                                    value={seatInputs[ev._id] ?? ''}
                                                    onChange={(e) =>
                                                        setSeatInputs({
                                                            ...seatInputs,
                                                            [ev._id]: e.target.value,
                                                        })
                                                    }
                                                    className="w-24 px-2.5 py-1 border border-slate-300 rounded text-xs"
                                                />
                                                <button
                                                    onClick={() => handleAddSeats(ev._id)}
                                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded"
                                                >
                                                    Add Seats
                                                </button>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => openEditModal(ev)}
                                                    className="flex-1 py-1 border border-slate-300 text-slate-700 text-xs font-medium rounded hover:bg-slate-50"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteEvent(ev._id)}
                                                    className="flex-1 py-1 border border-red-200 text-red-600 text-xs font-medium rounded hover:bg-red-50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Admin Create / Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
                        <h2 className="text-lg font-bold text-slate-900">
                            {editingId ? 'Edit Event' : 'Create New Event'}
                        </h2>
                        {modalError && (
                            <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
                                {modalError}
                            </div>
                        )}
                        <form onSubmit={handleSaveEvent} className="space-y-3">
                            <input
                                type="text"
                                required
                                placeholder="Event Code (e.g., EVT-101)"
                                value={eventForm.eventCode}
                                onChange={(e) =>
                                    setEventForm({ ...eventForm, eventCode: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <input
                                type="text"
                                required
                                placeholder="Event Name"
                                value={eventForm.name}
                                onChange={(e) =>
                                    setEventForm({ ...eventForm, name: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <input
                                type="text"
                                required
                                placeholder="Venue"
                                value={eventForm.venue}
                                onChange={(e) =>
                                    setEventForm({ ...eventForm, venue: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <select
                                value={eventForm.category}
                                onChange={(e) =>
                                    setEventForm({ ...eventForm, category: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                            >
                                <option value="concert">Concert</option>
                                <option value="conference">Conference</option>
                                <option value="sports">Sports</option>
                                <option value="theatre">Theatre</option>
                            </select>
                            <input
                                type="datetime-local"
                                min={toLocalDateTimeInput(new Date().toISOString())}
                                required
                                value={eventForm.dateTime}
                                onChange={(e) =>
                                    setEventForm({ ...eventForm, dateTime: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    placeholder="Ticket Price (₹)"
                                    value={eventForm.ticketPrice}
                                    onChange={(e) =>
                                        setEventForm({ ...eventForm, ticketPrice: e.target.value })
                                    }
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                />
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    required
                                    placeholder="Available Seats"
                                    value={eventForm.seatsAvailable}
                                    onChange={(e) =>
                                        setEventForm({
                                            ...eventForm,
                                            seatsAvailable: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 border border-slate-300 rounded-lg text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                                >
                                    {editingId ? 'Save Changes' : 'Create Event'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}