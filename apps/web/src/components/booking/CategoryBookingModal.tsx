"use client";

import { useState } from "react";
import { 
  X, Star, MapPin, ExternalLink, Calendar, Users, 
  Check, Clock, ShieldCheck, Car, Sparkles 
} from "lucide-react";
import { BusinessListing, CartAddOnItem, CategoryType } from "@/types/travel";
import { tripDays } from "@/lib/tripDates";
import { businessImageCategory, handleImageError } from "@/lib/imageFallback";

interface CategoryBookingModalProps {
  business: BusinessListing;
  defaultDate: string;
  defaultDayNumber: number;
  onClose: () => void;
  onAddToCart: (item: CartAddOnItem) => void;
  tripStartDate?: string;
  minDate?: string;
  maxDate?: string;
  allowedDates?: string[];
}

export function CategoryBookingModal({
  business,
  defaultDate,
  defaultDayNumber,
  onClose,
  onAddToCart,
  tripStartDate,
  minDate,
  maxDate,
  allowedDates,
}: CategoryBookingModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedRoomIndex, setSelectedRoomIndex] = useState(0);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(business.timeSlots?.[0] || "19:00");
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [checkInDate, setCheckInDate] = useState(defaultDate);
  const [checkOutDate, setCheckOutDate] = useState(() => {
    if (!defaultDate) return "";
    const d = new Date(defaultDate);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [guestCount, setGuestCount] = useState(2);
  const [specialRemarks, setSpecialRemarks] = useState("");
  const [pickupLocation, setPickupLocation] = useState("Colombo CMB Airport / Hotel");
  const [dropoffLocation, setDropoffLocation] = useState(business.city);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);

  // Compute calculated price
  let unitPrice = business.basePrice;
  if (business.category === "Hotel" && business.roomTypes?.[selectedRoomIndex]) {
    unitPrice = Math.round(business.basePrice * business.roomTypes[selectedRoomIndex].priceMultiplier);
  } else if (business.ticketTiers?.[selectedTierIndex]) {
    unitPrice = business.ticketTiers[selectedTierIndex].price;
  }
  const totalPrice = unitPrice * quantity;

  const handleConfirmBooking = () => {
    if (!checkInDate || (minDate && checkInDate < minDate) || (maxDate && checkInDate > maxDate) ||
      (allowedDates && !allowedDates.includes(checkInDate)) ||
      (business.category === "Hotel" && (checkOutDate <= checkInDate || (maxDate && checkOutDate > maxDate)))) {
      setDateError("Choose a date when this city is on your route and keep the stay within your trip dates."); return;
    }
    setDateError(null);
    setIsSubmitting(true);

    const bookingDetails: Record<string, unknown> = {
      remarks: specialRemarks,
      guestCount,
    };

    if (business.category === "Hotel") {
      bookingDetails.checkIn = checkInDate;
      bookingDetails.checkOut = checkOutDate;
      bookingDetails.roomType = business.roomTypes?.[selectedRoomIndex]?.name || "Standard Room";
      bookingDetails.beds = business.roomTypes?.[selectedRoomIndex]?.beds || "1 King";
    } else if (business.category === "Transport") {
      bookingDetails.pickupLocation = pickupLocation;
      bookingDetails.dropoffLocation = dropoffLocation;
      bookingDetails.pickupDate = checkInDate;
      bookingDetails.vehicleModel = business.vehicleDetails?.model || "Standard Car";
    } else {
      bookingDetails.date = checkInDate;
      bookingDetails.timeSlot = selectedTimeSlot;
      if (business.ticketTiers?.[selectedTierIndex]) {
        bookingDetails.ticketTier = business.ticketTiers[selectedTierIndex].name;
      }
    }

    setTimeout(() => {
      onAddToCart({
        id: `addon-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        listingId: business.id,
        category: business.category,
        title: business.name,
        city: business.city,
        dayNumber: tripStartDate ? tripDays(tripStartDate, checkInDate) ?? defaultDayNumber : defaultDayNumber,
        date: checkInDate,
        timeSlot: selectedTimeSlot,
        price: totalPrice,
        quantity,
        details: bookingDetails,
        image: business.image,
      });
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="relative bg-card text-card-foreground border border-border w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl my-auto flex flex-col md:flex-row max-h-[92vh]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 bg-background/80 hover:bg-background text-foreground p-2 rounded-full border border-border shadow-md transition-all"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* LEFT COLUMN: Business Presentation & Photos */}
        <div className="w-full md:w-1/2 bg-muted/40 flex flex-col border-b md:border-b-0 md:border-r border-border overflow-y-auto">
          {/* Main Visual */}
          <div className="relative h-56 sm:h-64 w-full shrink-0 overflow-hidden">
            <img
              src={business.image}
              alt={business.name}
              onError={(event) => handleImageError(event, businessImageCategory(business.category, business.tags))}
              className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              {business.category}
            </div>
            <div className="absolute bottom-3 right-3 bg-background/90 backdrop-blur-md text-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{business.rating}</span>
              <span className="text-muted-foreground font-normal">({business.reviewsCount})</span>
            </div>
          </div>

          {/* Details Content */}
          <div className="p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{business.city} • Verified Ceylon Partner</span>
              </div>
              <h2 className="text-2xl font-serif font-bold text-foreground mb-3">{business.name}</h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4">
                {business.description}
              </p>

              {/* Tags & Badges */}
              <div className="flex flex-wrap gap-1.5 mb-5">
                {business.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-medium bg-muted px-2.5 py-1 rounded-md text-foreground border border-border/50"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Features List */}
              {business.features && business.features.length > 0 && (
                <div className="space-y-1.5 mb-5">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground block">
                    Inclusions & Highlights
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {business.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-1.5 text-xs text-foreground">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Google Maps External Link Button */}
            <div className="pt-4 border-t border-border mt-4">
              <a
                href={business.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                <span>View verified location on Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Category-Specific Booking Configuration */}
        <div className="w-full md:w-1/2 p-6 flex flex-col justify-between bg-card overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-border mb-5">
              <div>
                <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest block">
                  {tripStartDate ? "Step 2 Add-On" : "Direct Booking"}
                </span>
                <h3 className="text-lg font-bold text-foreground">
                  Configure Your {business.category} Booking
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground block">Base Rate</span>
                <span className="text-xl font-serif font-bold text-amber-600">
                  ${unitPrice}
                  <span className="text-xs font-sans text-muted-foreground font-normal">
                    /{business.pricingUnit}
                  </span>
                </span>
              </div>
            </div>

            {/* --- CATEGORY FORM VARIATIONS --- */}
            <div className="space-y-4">
              
              {/* 1. HOTEL BOOKING FORM */}
              {business.category === "Hotel" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Check-in Date
                      </label>
                      <input
                        type="date"
                        min={minDate}
                        max={maxDate}
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Check-out Date
                      </label>
                      <input
                        type="date"
                        min={checkInDate}
                        max={maxDate}
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {business.roomTypes && business.roomTypes.length > 0 && (
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Select Room & Bed Type
                      </label>
                      <div className="space-y-2">
                        {business.roomTypes.map((room, idx) => (
                          <button
                            key={room.name}
                            type="button"
                            onClick={() => setSelectedRoomIndex(idx)}
                            className={`w-full p-3 rounded-xl border text-left flex items-center justify-between text-xs transition-all ${
                              selectedRoomIndex === idx
                                ? "border-amber-500 bg-amber-500/10 font-bold"
                                : "border-border bg-background hover:bg-muted"
                            }`}
                          >
                            <div>
                              <span className="block text-foreground font-semibold">{room.name}</span>
                              <span className="text-[11px] text-muted-foreground">{room.beds}</span>
                            </div>
                            <span className="text-amber-600 font-bold">
                              ${Math.round(business.basePrice * room.priceMultiplier)}/nt
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      Number of Guests (Beds Required)
                    </label>
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <input
                        type="number"
                        min="1"
                        max="8"
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={guestCount}
                        onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* 2. RESTAURANT / PUB / NIGHTCLUB BOOKING FORM */}
              {["Restaurant", "Pub", "NightClub"].includes(business.category) && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Reservation Date
                      </label>
                      <input
                        type="date"
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Preferred Time Slot
                      </label>
                      <select
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={selectedTimeSlot}
                        onChange={(e) => setSelectedTimeSlot(e.target.value)}
                      >
                        {(business.timeSlots || ["19:00", "20:30", "22:00"]).map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      Party Size (Seats / Passes)
                    </label>
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <input
                        type="number"
                        min="1"
                        max="20"
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* 3. ADVENTURE & SHOW BOOKING FORM */}
              {["Adventure", "Show", "Gem and Jewelleries"].includes(business.category) && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Activity Date
                      </label>
                      <input
                        type="date"
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Session / Time Slot
                      </label>
                      <select
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={selectedTimeSlot}
                        onChange={(e) => setSelectedTimeSlot(e.target.value)}
                      >
                        {(business.timeSlots || ["06:00 (Dawn)", "14:30 (Afternoon)"]).map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      Number of Participants (Tickets)
                    </label>
                    <div className="flex items-center border border-border rounded-xl overflow-hidden w-fit">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="px-4 py-2 bg-muted hover:bg-muted/80 font-bold text-sm"
                      >
                        -
                      </button>
                      <span className="px-6 py-2 font-bold text-sm text-foreground">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + 1)}
                        className="px-4 py-2 bg-muted hover:bg-muted/80 font-bold text-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* 4. TRANSPORT BOOKING FORM */}
              {business.category === "Transport" && (
                <>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      Pickup Location
                    </label>
                    <input
                      type="text"
                      className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      placeholder="e.g. Bandaranaike Intl Airport CMB / Hotel"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      Dropoff Destination
                    </label>
                    <input
                      type="text"
                      className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                      value={dropoffLocation}
                      onChange={(e) => setDropoffLocation(e.target.value)}
                      placeholder="e.g. Kandy, Ella, or Galle"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Service Date
                      </label>
                      <input
                        type="date"
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                        Days Required
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="21"
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium text-foreground outline-none focus:border-amber-500"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Special Requests / Remarks */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Special Notes & Dietary Requirements (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. High floor room, Vegetarian diet, Late check-in..."
                  className="w-full p-2.5 rounded-xl bg-background border border-border text-xs text-foreground outline-none focus:border-amber-500"
                  value={specialRemarks}
                  onChange={(e) => setSpecialRemarks(e.target.value)}
                />
              </div>

            </div>
          </div>

          {/* FOOTER TOTAL & ADD TO CART CTA */}
          <div className="pt-5 border-t border-border mt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest block">
                  Add-On Total
                </span>
                <span className="text-2xl font-serif font-bold text-amber-600">
                  ${totalPrice}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Assigned to Day {tripStartDate ? tripDays(tripStartDate, checkInDate) ?? defaultDayNumber : defaultDayNumber} ({checkInDate})
              </span>
            </div>
            {dateError && <p role="alert" className="mb-3 text-xs font-semibold text-red-700">{dateError}</p>}

            <button
              onClick={handleConfirmBooking}
              disabled={isSubmitting}
              className="w-full py-4 rounded-xl bg-[#0c0f12] text-[#f6ff52] hover:bg-black font-bold text-sm tracking-wide transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#f6ff52]" />
              <span>{isSubmitting ? "Adding to Trip..." : "Confirm & Add to Day Schedule"}</span>
            </button>
            <p className="text-[10px] text-center text-muted-foreground mt-2">
              Free cancellation up to 48 hours prior. Seamlessly itemized in your checkout voucher.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
