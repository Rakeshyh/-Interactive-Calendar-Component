import React, { useState, useEffect, useMemo } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval, 
  isWithinInterval,
  isBefore,
  parseISO
} from 'date-fns';
import { ChevronLeft, ChevronRight, StickyNote, Calendar as CalendarIcon, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface DateNote {
  id: string;
  date: string;
  text: string;
}

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [notes, setNotes] = useState<DateNote[]>(() => {
    const saved = localStorage.getItem('calendar-notes');
    return saved ? JSON.parse(saved) : [];
  });
  const [generalNote, setGeneralNote] = useState(() => {
    return localStorage.getItem(`general-note-${format(currentMonth, 'yyyy-MM')}`) || '';
  });

  // Save notes to localStorage
  useEffect(() => {
    localStorage.setItem('calendar-notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(`general-note-${format(currentMonth, 'yyyy-MM')}`, generalNote);
  }, [generalNote, currentMonth]);

  // Update general note when month changes
  useEffect(() => {
    setGeneralNote(localStorage.getItem(`general-note-${format(currentMonth, 'yyyy-MM')}`) || '');
  }, [currentMonth]);

  const onDateClick = (day: Date) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(day);
      setEndDate(null);
    } else if (startDate && !endDate) {
      if (isBefore(day, startDate)) {
        setStartDate(day);
        setEndDate(null);
      } else {
        setEndDate(day);
      }
    }
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const renderHeader = () => {
    return (
      <div className="flex items-center justify-between px-4 py-6 border-b border-stone-200">
        <div className="flex flex-col">
          <h2 className="text-4xl font-serif font-bold text-stone-900 tracking-tight">
            {format(currentMonth, 'MMMM')}
          </h2>
          <span className="text-stone-400 font-sans text-sm uppercase tracking-widest font-medium">
            {format(currentMonth, 'yyyy')}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={prevMonth}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={nextMonth}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 border-b border-stone-200 bg-stone-50/50">
        {days.map((day) => (
          <div key={day} className="py-3 text-center text-[10px] uppercase tracking-widest font-bold text-stone-400">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDateRange = startOfWeek(monthStart);
    const endDateRange = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDateRange;

    while (day <= endDateRange) {
      for (let i = 0; i < 7; i++) {
        const cloneDay = day;
        const isSelected = (startDate && isSameDay(day, startDate)) || (endDate && isSameDay(day, endDate));
        const isInRange = startDate && endDate && isWithinInterval(day, { start: startDate, end: endDate });
        const isCurrentMonth = isSameMonth(day, monthStart);
        const isToday = isSameDay(day, new Date());
        const hasNote = notes.some(n => isSameDay(parseISO(n.date), cloneDay));

        days.push(
          <div
            key={day.toString()}
            className={cn(
              "relative h-24 sm:h-32 border-r border-b border-stone-200 p-2 transition-all cursor-pointer group",
              !isCurrentMonth && "bg-stone-50/30 text-stone-300",
              isInRange && !isSelected && "bg-stone-100/80",
              isSelected && "bg-stone-900 text-white z-10 shadow-lg"
            )}
            onClick={() => onDateClick(cloneDay)}
          >
            <div className="flex justify-between items-start">
              <span className={cn(
                "text-sm font-medium",
                isSelected ? "text-white" : "text-stone-600",
                !isCurrentMonth && "text-stone-300"
              )}>
                {format(day, 'd')}
              </span>
              {isToday && !isSelected && (
                <span className="text-[8px] uppercase tracking-tighter font-bold text-stone-900 bg-stone-200 px-1 rounded">
                  Today
                </span>
              )}
            </div>
            
            {hasNote && (
              <div className={cn(
                "absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full",
                isSelected ? "bg-white" : "bg-stone-400"
              )} />
            )}

            {/* Hover state indicator */}
            <div className="absolute inset-0 bg-stone-900/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }
    return <div className="bg-white">{rows}</div>;
  };

  const addNote = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const text = formData.get('note') as string;
    if (!text || !startDate) return;

    const newNote: DateNote = {
      id: Math.random().toString(36).substr(2, 9),
      date: format(startDate, 'yyyy-MM-dd'),
      text
    };

    setNotes([...notes, newNote]);
    e.currentTarget.reset();
  };

  const deleteNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
  };

  const selectedDateNotes = useMemo(() => {
    if (!startDate) return [];
    return notes.filter(n => isSameDay(parseISO(n.date), startDate));
  }, [notes, startDate]);

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-[#FDFCFB] font-sans">
      {/* Left Section: Hero & Notes */}
      <div className="w-full lg:w-[400px] xl:w-[450px] lg:h-screen lg:sticky lg:top-0 flex flex-col border-r border-stone-200 bg-white shadow-sm overflow-y-auto">
        {/* Hero Image */}
        <div className="relative h-64 lg:h-80 overflow-hidden group">
          <img 
            src={`https://picsum.photos/seed/${format(currentMonth, 'MMMM')}/800/600`}
            alt="Monthly Visual"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute bottom-6 left-6 text-white">
            <p className="text-xs uppercase tracking-[0.2em] font-bold opacity-80 mb-1">Visual Anchor</p>
            <h3 className="text-2xl font-serif italic">{format(currentMonth, 'MMMM')} Edition</h3>
          </div>
        </div>

        {/* Notes Section */}
        <div className="flex-1 p-6 space-y-8">
          {/* General Month Note */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <StickyNote size={18} className="text-stone-400" />
              <h4 className="text-xs uppercase tracking-widest font-bold text-stone-500">Monthly Memo</h4>
            </div>
            <textarea
              value={generalNote}
              onChange={(e) => setGeneralNote(e.target.value)}
              placeholder="Jot down general thoughts for this month..."
              className="w-full h-32 p-4 bg-stone-50 border border-stone-100 rounded-xl text-sm text-stone-600 focus:outline-none focus:ring-2 focus:ring-stone-200 transition-all resize-none placeholder:text-stone-300"
            />
          </section>

          {/* Date Specific Notes */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarIcon size={18} className="text-stone-400" />
                <h4 className="text-xs uppercase tracking-widest font-bold text-stone-500">
                  {startDate ? format(startDate, 'MMM d') : 'Select a date'} Notes
                </h4>
              </div>
            </div>

            {startDate ? (
              <div className="space-y-4">
                <form onSubmit={addNote} className="flex gap-2">
                  <input
                    name="note"
                    type="text"
                    placeholder="Add a note for this day..."
                    className="flex-1 px-4 py-2 bg-stone-50 border border-stone-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-200 transition-all"
                  />
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
                  >
                    Add
                  </button>
                </form>

                <div className="space-y-2">
                  {selectedDateNotes.length > 0 ? (
                    selectedDateNotes.map((note) => (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={note.id} 
                        className="group flex items-center justify-between p-3 bg-stone-50 border border-stone-100 rounded-lg"
                      >
                        <p className="text-sm text-stone-600">{note.text}</p>
                        <button 
                          onClick={() => deleteNote(note.id)}
                          className="p-1 text-stone-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </motion.div>
                    ))
                  ) : (
                    <p className="text-sm text-stone-400 italic">No notes for this date yet.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 border-2 border-dashed border-stone-100 rounded-2xl text-center">
                <p className="text-sm text-stone-400">Select a date on the grid to add specific notes.</p>
              </div>
            )}
          </section>

          {/* Range Selection Info */}
          {startDate && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 bg-stone-900 text-white rounded-2xl shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-widest font-bold opacity-60">
                  {endDate ? 'Selected Range' : 'Start Date Selected'}
                </p>
                <button 
                  onClick={() => { setStartDate(null); setEndDate(null); }}
                  className="text-[10px] uppercase tracking-widest font-bold hover:text-red-400 transition-colors"
                >
                  Clear
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-lg font-serif italic">{format(startDate, 'MMM d')}</span>
                  <span className="text-[10px] opacity-60">{format(startDate, 'EEEE')}</span>
                </div>
                {endDate && (
                  <>
                    <div className="h-px flex-1 bg-white/20 mx-4" />
                    <div className="flex flex-col text-right">
                      <span className="text-lg font-serif italic">{format(endDate, 'MMM d')}</span>
                      <span className="text-[10px] opacity-60">{format(endDate, 'EEEE')}</span>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Right Section: Calendar Grid */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentMonth.toString()}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="flex-1 flex flex-col"
          >
            {renderHeader()}
            {renderDays()}
            <div className="flex-1 overflow-y-auto">
              {renderCells()}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
