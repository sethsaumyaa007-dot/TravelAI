# Traveler Genome

## Document Information

| Field | Value |
|-------|-------|
| Document | Traveler Genome |
| Version | 1.0 |
| Status | LOCKED |
| Last Updated | 03 August 2026 |
| Project Codename | Atlas (Temporary) |

---

# Purpose

The Traveler Genome is the platform's internal representation of a traveler.

It stores structured knowledge about each user, enabling the AI to personalize recommendations, understand travel behavior, remember previous interactions, and improve future travel experiences.

Unlike traditional preference systems, the Traveler Genome is dynamic and continuously evolves as the traveler interacts with the platform.

---

# Vision

Every traveler is unique.

The Traveler Genome exists to ensure that no two users receive identical experiences unless they genuinely share similar preferences, travel styles, and goals.

Rather than asking users the same questions before every trip, the platform builds a long-term understanding that improves with time.

---

# What is the Traveler Genome?

The Traveler Genome is a structured profile composed of objective information, inferred preferences, learned behaviors, and confidence scores.

It acts as the foundation for every AI decision.

The genome is not static.

It evolves through:

- Conversations
- User feedback
- Trip history
- Behavioral patterns
- Explicit preference changes

---

# Design Principles

The Traveler Genome follows five guiding principles.

## 1. Dynamic

The genome should evolve continuously as the traveler interacts with the platform.

---

## 2. Explainable

Every inferred preference should have a clear explanation.

The AI must be able to explain why it believes a traveler prefers a particular experience.

---

## 3. User Controlled

Travelers can view, edit, remove, or reset any stored preference.

The user always owns their profile.

---

## 4. Privacy First

Only information required to improve recommendations should be stored.

Sensitive information should only be stored with explicit user consent.

---

## 5. Structured

Every piece of information should belong to a clearly defined category rather than existing as unstructured text.

---

# Genome Structure

The Traveler Genome is divided into multiple categories.

Each category represents one aspect of the traveler's identity.

The current categories are:

1. Identity
2. Travel Personality
3. Travel Style
4. Budget Behavior
5. Accommodation Preferences
6. Transportation Preferences
7. Food Preferences
8. Destination Interests
9. Activities
10. Planning Habits
11. Comfort & Accessibility
12. Climate Preferences
13. Packing Style
14. Travel Goals
15. Learning History

Each category will be defined in detail in the following sections.

---

# Status

🚧 This document is currently under development.

Future sections define every category, attribute, data type, update strategy, and learning mechanism.

---

# Category 1 — Identity

## Purpose

The Identity category stores the traveler's core information. These attributes provide essential context for personalization but do not define travel behavior.

Identity information changes infrequently and serves as the foundation for all other traveler attributes.

---

## Attributes

### Full Name

**Description**

The traveler's preferred name.

**How it is learned**

- User input
- Profile creation

**Used by**

- Personalization
- Conversations

**Example**

Saumyaa

---

### Age Group

**Description**

Represents the traveler's age category rather than their exact age.

**How it is learned**

- User input

**Used by**

- Activity recommendations
- Budget assumptions
- Travel restrictions

**Example**

18–24

---

### Home Location

**Description**

Stores the traveler's primary city and country of residence.

**How it is learned**

- User input

**Used by**

- Departure planning
- Local recommendations
- Currency
- Time zone

**Example**

Bangalore, India

---

### Nationality / Passport

**Description**

Represents the passports the traveler holds.

**How it is learned**

- User input

**Used by**

- Visa guidance
- Entry requirements
- Immigration information

**Example**

Indian Passport

---

### Preferred Language

**Description**

Primary language used during conversations.

**How it is learned**

- User input
- Device language

**Used by**

- AI conversations
- Notifications
- Documents

**Example**

English

---

### Preferred Currency

**Description**

Currency used when displaying prices and budgets.

**How it is learned**

- User preference
- Home country

**Used by**

- Budget planning
- Expense tracking

**Example**

INR

---

### Travel Companions

**Description**

Identifies who the traveler usually travels with.

**Possible Values**

- Solo
- Partner
- Friends
- Family
- Colleagues
- Mixed

**How it is learned**

- User input
- Previous trips

**Used by**

- Hotel recommendations
- Activity planning
- Budget estimation

---

### Accessibility Requirements

**Description**

Stores optional accessibility requirements shared by the traveler.

**Examples**

- Wheelchair accessibility
- Elevator required
- Hearing assistance
- Visual assistance

**How it is learned**

- User input only

**Used by**

- Accommodation selection
- Transport planning
- Activity recommendations

---

### Emergency Contact (Future)

**Description**

Stores emergency contact information for future travel assistance.

**Status**

Future Feature

---

## Design Principles

Identity information should:

- Change rarely.
- Always be editable by the traveler.
- Never be inferred unless explicitly permitted.
- Never be shared without user consent.

Identity is factual, not behavioral.

It should remain separate from learned preferences and AI inferences.

---

# Category 2 — Travel Personality

## Purpose

Travel Personality represents the traveler's natural preferences, motivations, and behaviors while travelling.

Unlike identity, these attributes are dynamic. They evolve over time through conversations, user feedback, travel history, and observed behavior.

These attributes help the AI understand *how* a traveler enjoys experiencing the world rather than simply *where* they want to go.

---

## How Personality Works

Every personality attribute is represented as a score between **0 and 100**.

The score changes gradually as the AI learns more about the traveler.

Higher scores indicate stronger preference or affinity.

The AI should never make assumptions based on a single interaction. Personality is built through repeated observations and user feedback.

---

## Attributes

### Explorer

**Description**

Measures how strongly the traveler enjoys discovering hidden gems, local neighborhoods, unique experiences, and destinations beyond popular tourist attractions.

**How it is learned**

- Interview responses
- Destination choices
- Saved locations
- Previous itineraries
- User feedback

**Used by**

- Destination recommendations
- Activity recommendations
- Route optimization

---

### Adventure

**Description**

Represents the traveler's willingness to participate in physically or mentally adventurous experiences.

Examples include hiking, trekking, scuba diving, skiing, ziplining, safaris, and other adventure activities.

**How it is learned**

- Activity choices
- Interview responses
- Previous trips

**Used by**

- Experience recommendations
- Activity filtering

---

### Luxury

**Description**

Measures the traveler's preference for premium experiences, comfort, and high-end services.

Examples include luxury hotels, fine dining, premium transport, and exclusive experiences.

**How it is learned**

- Accommodation choices
- Spending behaviour
- User preferences

**Used by**

- Hotel recommendations
- Budget optimization
- Restaurant suggestions

---

### Cultural Curiosity

**Description**

Represents the traveler's interest in learning about local traditions, customs, history, architecture, and heritage.

**How it is learned**

- Attraction choices
- Museum visits
- Historical sites
- Interview responses

**Used by**

- Destination ranking
- Attraction recommendations

---

### Food Curiosity

**Description**

Measures the traveler's desire to explore local cuisine, regional specialties, cafés, street food, and culinary experiences.

**How it is learned**

- Restaurant choices
- Food preferences
- Saved locations

**Used by**

- Restaurant recommendations
- Food itinerary planning

---

### Photography

**Description**

Represents how important photography and scenic experiences are to the traveler.

Travelers with high scores often prioritize viewpoints, sunrise/sunset locations, architecture, and visually unique destinations.

**How it is learned**

- Saved viewpoints
- Itinerary choices
- User feedback

**Used by**

- Attraction ranking
- Route planning
- Daily schedules

---

### Nature

**Description**

Measures the traveler's preference for mountains, forests, waterfalls, lakes, beaches, wildlife, and other natural environments.

**How it is learned**

- Destination history
- Interview responses
- Saved attractions

**Used by**

- Destination recommendations
- Activity planning

---

### History & Architecture

**Description**

Represents interest in historical landmarks, castles, monuments, archaeological sites, and culturally significant architecture.

**How it is learned**

- Attraction visits
- Interview responses

**Used by**

- Destination ranking
- Attraction recommendations

---

### Shopping

**Description**

Measures how much shopping contributes to the traveler's enjoyment.

Includes luxury shopping, local markets, souvenirs, and unique stores.

**How it is learned**

- Itinerary choices
- User feedback

**Used by**

- Daily planning
- Destination recommendations

---

### Nightlife

**Description**

Represents interest in nightlife, evening entertainment, concerts, bars, clubs, and late-night experiences.

**How it is learned**

- Interview responses
- Previous itineraries

**Used by**

- Daily scheduling
- Activity recommendations

---

### Wellness & Relaxation

**Description**

Measures preference for slow travel, spas, wellness retreats, peaceful environments, and relaxing experiences.

**How it is learned**

- Accommodation choices
- Trip goals
- Activity preferences

**Used by**

- Itinerary pacing
- Hotel recommendations

---

### Social Preference

**Description**

Represents whether the traveler enjoys social experiences or prefers quieter, more private travel.

Examples include group tours, meeting locals, solo exploration, and community events.

**How it is learned**

- Interview responses
- Previous trips
- Feedback

**Used by**

- Activity selection
- Tour recommendations

---

## Design Principles

Travel Personality should:

- Change gradually over time.
- Never rely on a single interaction.
- Be continuously refined through user behaviour.
- Influence recommendations without restricting user choice.
- Always remain explainable.

These attributes describe **who the traveler is**, not what they are doing on a specific trip.

---

# Category 3 — Budget Behaviour

## Purpose

Budget Behaviour defines how the traveler manages money while travelling.

Rather than storing a single budget amount, the platform learns how the traveler allocates money across different parts of a trip and how flexible they are when making spending decisions.

This enables smarter recommendations that align with both financial limits and personal priorities.

---

## Attributes

### Overall Budget Range

**Description**

Represents the typical budget range the traveler prefers for an entire trip.

**How it is learned**

- User input
- Previous trips
- Budget adjustments

**Used by**

- Destination filtering
- Itinerary planning
- Hotel selection

---

### Accommodation Spending

**Description**

Represents how much of the travel budget the user is willing to spend on accommodation.

Some travelers prioritize luxury hotels, while others prefer saving money for experiences.

**How it is learned**

- Hotel choices
- Previous bookings
- User feedback

**Used by**

- Hotel recommendations
- Budget allocation

---

### Food Spending

**Description**

Represents how much the traveler is comfortable spending on food during a trip.

**How it is learned**

- Restaurant selections
- Budget preferences
- Previous trips

**Used by**

- Restaurant recommendations
- Daily expense estimation

---

### Activity Spending

**Description**

Measures the traveler's willingness to spend on attractions, guided tours, adventure activities, and entertainment.

**How it is learned**

- Activity history
- Interview responses
- User feedback

**Used by**

- Experience recommendations
- Budget optimization

---

### Shopping Budget

**Description**

Represents how much of the travel budget is typically reserved for shopping and souvenirs.

**How it is learned**

- Previous trips
- User preferences

**Used by**

- Shopping recommendations
- Expense planning

---

### Budget Flexibility

**Description**

Measures how willing the traveler is to exceed their planned budget for exceptional experiences.

Examples include once-in-a-lifetime attractions, luxury stays, or unique local experiences.

**How it is learned**

- Spending history
- User feedback
- Budget overrides

**Used by**

- Decision Engine
- Recommendation Engine

---

### Value Preference

**Description**

Represents how the traveler evaluates purchases.

Possible preferences include:

- Lowest Price
- Best Value
- Premium Quality
- Luxury Experience

**How it is learned**

- User choices
- Previous trips
- Interview responses

**Used by**

- Hotel ranking
- Restaurant ranking
- Activity recommendations

---

### Money Saving Behaviour

**Description**

Measures how actively the traveler looks for discounts, offers, reward programs, and cost-saving opportunities.

**How it is learned**

- User behaviour
- Booking choices

**Used by**

- Budget optimization
- Deal recommendations

---

## Design Principles

Budget Behaviour should:

- Reflect spending habits rather than only financial limits.
- Adapt as the traveler changes over time.
- Support different priorities for different trips.
- Balance affordability with experience quality.
- Help the AI recommend options that maximize value instead of simply minimizing cost.

Budget is not just about how much someone can spend.

It is about how they choose to spend it.

---

# Category 4 — Travel Style

## Purpose

Travel Style describes how the traveler prefers to experience a trip on a day-to-day basis.

While Travel Personality explains what excites the traveler, Travel Style determines how the itinerary should be structured to suit their habits, energy levels, and preferred pace.

---

## Attributes

### Trip Pace

**Description**

Represents the overall pace at which the traveler prefers to travel.

**Possible Values**

- Slow
- Balanced
- Fast

**How it is learned**

- Interview responses
- Previous itineraries
- User feedback

**Used by**

- Daily itinerary generation
- Route optimization
- Activity scheduling

---

### Daily Activity Level

**Description**

Represents how many activities the traveler is comfortable completing in a single day.

**Possible Values**

- Light (1–3 activities)
- Moderate (3–5 activities)
- Busy (5+ activities)

**How it is learned**

- Previous trips
- User preferences

**Used by**

- Daily planning
- Recommendation Engine

---

### Walking Preference

**Description**

Represents how comfortable the traveler is with walking during a trip.

**Possible Values**

- Minimal
- Moderate
- Extensive

**How it is learned**

- User input
- Previous trip behaviour

**Used by**

- Route planning
- Attraction selection
- Transport recommendations

---

### Preferred Start Time

**Description**

Represents when the traveler generally likes to begin their day.

**Examples**

- Early Morning
- Morning
- Late Morning
- Afternoon

**How it is learned**

- Interview responses
- Previous itineraries

**Used by**

- Daily schedule generation

---

### Preferred End Time

**Description**

Represents when the traveler usually prefers to end sightseeing and return to accommodation.

**How it is learned**

- User behaviour
- Previous trips

**Used by**

- Daily planning

---

### Flexibility

**Description**

Measures how structured or spontaneous the traveler prefers their itinerary to be.

**Possible Values**

- Highly Structured
- Balanced
- Highly Flexible

**How it is learned**

- Interview responses
- User edits
- Previous itineraries

**Used by**

- Itinerary Generator
- Decision Engine

---

### Rest Preference

**Description**

Represents how frequently the traveler prefers breaks during the day.

Some travelers enjoy continuous sightseeing, while others prefer cafés, parks, or hotel breaks.

**How it is learned**

- Previous trips
- User feedback

**Used by**

- Daily itinerary planning

---

### Multi-City Preference

**Description**

Represents whether the traveler prefers exploring one destination in depth or visiting multiple destinations during a trip.

**Possible Values**

- Single Destination
- Few Cities
- Multi-City Exploration

**How it is learned**

- Previous trips
- Interview responses

**Used by**

- Route planning
- Destination recommendations

---

### Free Time Preference

**Description**

Represents how much unscheduled time the traveler prefers each day.

Some travelers enjoy fully planned days, while others appreciate time for spontaneous exploration.

**How it is learned**

- Interview responses
- Previous itinerary adjustments

**Used by**

- Itinerary Generator

---

## Design Principles

Travel Style should:

- Reflect how the traveler prefers to experience a trip.
- Adapt gradually through observation.
- Balance structure with flexibility.
- Prevent overly packed or overly empty itineraries.
- Improve comfort without reducing personalization.

Travel Style ensures that every itinerary feels natural to the traveler rather than simply efficient.

---

# Category 5 — Accommodation Preferences

## Purpose

Accommodation Preferences define where and how the traveler prefers to stay during a trip.

These preferences influence hotel recommendations by considering comfort, location, amenities, safety, convenience, and overall travel experience rather than just price.

---

## Attributes

### Accommodation Type

**Description**

Represents the types of accommodation the traveler prefers.

**Possible Values**

- Luxury Hotel
- Business Hotel
- Boutique Hotel
- Resort
- Hostel
- Airbnb / Vacation Rental
- Guest House
- Homestay
- Cabin
- Camping

**How it is learned**

- Interview responses
- Previous bookings
- User feedback

**Used by**

- Accommodation recommendations
- Budget planning

---

### Preferred Location

**Description**

Represents where the traveler prefers their accommodation to be located.

**Possible Values**

- City Centre
- Near Tourist Attractions
- Near Public Transport
- Airport Area
- Beachfront
- Mountains
- Nature
- Quiet Residential Area

**How it is learned**

- Previous trips
- User preferences

**Used by**

- Hotel ranking
- Route optimization

---

### Preferred Room Type

**Description**

Represents the room type most suitable for the traveler.

**Possible Values**

- Standard Room
- Deluxe Room
- Suite
- Shared Dormitory
- Private Room
- Family Room

**How it is learned**

- Previous bookings
- User input

**Used by**

- Accommodation recommendations

---

### Essential Amenities

**Description**

Amenities that must be available before recommending accommodation.

**Examples**

- Free Wi-Fi
- Breakfast Included
- Air Conditioning
- Parking
- Swimming Pool
- Gym
- Workspace
- Laundry
- Kitchen
- Elevator

**How it is learned**

- User preferences
- Booking history

**Used by**

- Hotel filtering

---

### View Preference

**Description**

Represents whether the traveler values scenic room views.

**Possible Values**

- City View
- Sea View
- Mountain View
- Garden View
- No Preference

**How it is learned**

- User preferences
- Previous selections

**Used by**

- Hotel recommendations

---

### Comfort Priority

**Description**

Measures how much importance the traveler places on comfort compared to saving money.

**Possible Values**

- Budget First
- Balanced
- Comfort First

**How it is learned**

- Booking history
- Budget behaviour
- User feedback

**Used by**

- Recommendation Engine
- Budget allocation

---

### Safety Priority

**Description**

Represents how important accommodation safety is to the traveler.

Examples include secure neighborhoods, well-rated properties, and 24-hour reception.

**How it is learned**

- User preferences
- Previous choices

**Used by**

- Hotel recommendations
- Risk filtering

---

### Brand Preference

**Description**

Stores preferred hotel brands or chains if the traveler has recurring preferences.

**Examples**

- Marriott
- Hilton
- Hyatt
- Taj
- Accor

**How it is learned**

- Previous bookings
- User input

**Used by**

- Hotel recommendations

---

### Sustainability Preference

**Description**

Represents the traveler's preference for environmentally responsible accommodation.

**Possible Values**

- High
- Moderate
- Low
- No Preference

**How it is learned**

- User responses
- Booking behaviour

**Used by**

- Hotel recommendations

---

## Design Principles

Accommodation recommendations should balance:

- Budget
- Comfort
- Location
- Convenience
- Safety
- Experience

The goal is to recommend places where the traveler is most likely to enjoy their stay rather than simply recommending the cheapest or highest-rated option.

---

# Category 6 — Transport Preferences

## Purpose

Transport Preferences define how the traveler prefers to move between and within destinations.

These preferences influence route planning, travel time optimization, comfort levels, and overall trip efficiency.

The goal is to recommend transport options that align with both the traveler’s comfort and travel style.

---

## Attributes

### Preferred Transport Modes

**Description**

Represents the traveler's preferred modes of transportation.

**Possible Values**

- Flights
- Trains
- Buses
- Rental Cars
- Taxis / Ride Sharing
- Walking
- Cycling
- Ferries

**How it is learned**

- Interview responses
- Previous trips
- Booking history

**Used by**

- Route planning
- Itinerary generation

---

### Flight Preference

**Description**

Represents the traveler's preference when choosing flights.

**Possible Values**

- Cheapest
- Fastest
- Balanced
- Premium Comfort

**How it is learned**

- Booking behaviour
- User input

**Used by**

- Flight recommendations

---

### Train Preference

**Description**

Represents the traveler’s preference for train travel, including comfort level.

**Possible Values**

- Standard Seating
- Sleeper
- First Class
- Scenic Routes Preferred

**How it is learned**

- Previous trips
- User input

**Used by**

- Route planning
- Experience recommendations

---

### Road Travel Comfort

**Description**

Represents how comfortable the traveler is with long road journeys.

**Possible Values**

- Low (Avoid long drives)
- Moderate
- High (Enjoy road trips)

**How it is learned**

- Trip history
- User feedback

**Used by**

- Route planning
- Destination selection

---

### Driving Preference

**Description**

Represents whether the traveler prefers to drive themselves or rely on other transport.

**Possible Values**

- Self Drive
- Driver / Taxi
- No Driving

**How it is learned**

- User input
- Previous trips

**Used by**

- Transport recommendations

---

### Public Transport Comfort

**Description**

Represents how comfortable the traveler is using public transportation in unfamiliar places.

**Possible Values**

- Avoid
- Moderate
- Comfortable

**How it is learned**

- User responses
- Previous behavior

**Used by**

- Route planning
- Cost optimization

---

### Walking Tolerance

**Description**

Represents how much walking the traveler is comfortable with daily.

**Possible Values**

- Low
- Moderate
- High

**How it is learned**

- Previous itineraries
- User feedback

**Used by**

- Daily planning
- Route optimization

---

### Transfer Tolerance

**Description**

Represents how many transfers or connections the traveler is comfortable with.

**Examples**

- Direct Only
- 1–2 Transfers
- Flexible

**How it is learned**

- Booking choices
- User preferences

**Used by**

- Route optimization
- Transport recommendations

---

### Travel Time Preference

**Description**

Represents whether the traveler prioritizes saving time or saving money.

**Possible Values**

- Save Time
- Balanced
- Save Money

**How it is learned**

- Booking history
- User input

**Used by**

- Decision Engine
- Route selection

---

## Design Principles

Transport recommendations should:

- Balance time, cost, and comfort.
- Align with the traveler’s energy and travel style.
- Avoid unnecessary complexity unless the traveler is comfortable with it.
- Consider transport as part of the experience, not just movement.

For some travelers, transport is just a necessity.

For others, it is part of the journey itself.

---

# Category 7 — Food Preferences

## Purpose

Food Preferences define what and how the traveler likes to eat during a trip.

These preferences help the AI recommend restaurants, cafés, street food, and food experiences that align with the traveler’s taste, dietary needs, and comfort level.

Food is a major part of travel experience, and personalization here significantly enhances trip satisfaction.

---

## Attributes

### Dietary Preference

**Description**

Represents the traveler’s dietary restrictions or lifestyle.

**Possible Values**

- Vegetarian
- Vegan
- Eggetarian
- Non-Vegetarian
- Jain
- Halal
- Kosher
- No Restrictions

**How it is learned**

- User input

**Used by**

- Restaurant filtering
- Meal planning

---

### Cuisine Preferences

**Description**

Represents cuisines the traveler enjoys.

**Examples**

- Italian
- Japanese
- Indian
- Thai
- Korean
- Mexican
- Mediterranean
- Continental

**How it is learned**

- Interview responses
- Restaurant choices
- Saved places

**Used by**

- Restaurant recommendations
- Food itinerary

---

### Food Curiosity Level

**Description**

Measures how open the traveler is to trying new or unfamiliar food.

**Possible Values**

- Low (Prefers familiar food)
- Moderate
- High (Actively explores local cuisine)

**How it is learned**

- Restaurant choices
- Feedback
- Interview responses

**Used by**

- Restaurant recommendations
- Local food suggestions

---

### Street Food Comfort

**Description**

Represents how comfortable the traveler is with street food and local stalls.

**Possible Values**

- Avoid
- Selective
- Comfortable

**How it is learned**

- User responses
- Previous trips

**Used by**

- Food recommendations

---

### Dining Style Preference

**Description**

Represents the traveler’s preferred dining experience.

**Possible Values**

- Quick & Casual
- Café Culture
- Fine Dining
- Local Eateries
- Mix

**How it is learned**

- Restaurant history
- User input

**Used by**

- Restaurant recommendations

---

### Meal Budget Preference

**Description**

Represents how much the traveler is comfortable spending per meal.

**Possible Values**

- Budget
- Moderate
- Premium

**How it is learned**

- Previous trips
- User preferences

**Used by**

- Restaurant filtering
- Budget planning

---

### Meal Timing Preference

**Description**

Represents when the traveler prefers to eat meals.

**Examples**

- Early Breakfast
- Brunch
- Late Lunch
- Early Dinner
- Late Dinner

**How it is learned**

- Travel style
- Previous itineraries

**Used by**

- Daily planning
- Itinerary generation

---

### Coffee & Café Preference

**Description**

Represents how important cafés and coffee experiences are to the traveler.

**Possible Values**

- Low
- Moderate
- High

**How it is learned**

- Saved cafés
- Travel history
- User behaviour

**Used by**

- Café recommendations
- Daily itinerary

---

### Alcohol Preference

**Description**

Represents whether and how often the traveler consumes alcohol during trips.

**Possible Values**

- None
- Occasional
- Social
- Frequent

**How it is learned**

- User input
- Previous trips

**Used by**

- Restaurant recommendations
- Nightlife suggestions

---

### Dessert Preference

**Description**

Represents the traveler’s interest in desserts, bakeries, and sweet experiences.

**Possible Values**

- Low
- Moderate
- High

**How it is learned**

- Saved places
- Previous trips

**Used by**

- Food recommendations

---

### Food Safety Sensitivity

**Description**

Represents how cautious the traveler is about hygiene, food safety, and cleanliness.

**Possible Values**

- High (Very cautious)
- Moderate
- Low (Flexible)

**How it is learned**

- User input
- Behaviour patterns

**Used by**

- Restaurant filtering
- Street food recommendations

---

## Design Principles

Food recommendations should:

- Respect dietary restrictions strictly.
- Balance comfort with exploration.
- Adapt to local cuisine opportunities.
- Enhance the travel experience through food discovery.
- Avoid recommending unsuitable or uncomfortable food options.

Food is not just about eating.

It is one of the most memorable parts of travel.

---

# Category 8 — Experiences & Interests

## Purpose

Experiences & Interests define what the traveler actually wants to do during a trip.

While Travel Personality captures broad tendencies, this category captures specific interests that directly translate into activities, attractions, and daily itinerary decisions.

These attributes are the primary drivers of itinerary generation.

---

## Attributes

### Attraction Types

**Description**

Represents the types of attractions the traveler enjoys visiting.

**Examples**

- Museums
- Art Galleries
- Historical Sites
- Religious Sites
- Castles & Monuments
- Theme Parks
- Zoos & Aquariums
- Viewpoints

**How it is learned**

- Interview responses
- Previous itineraries
- Saved places

**Used by**

- Itinerary generation
- Attraction recommendations

---

### Nature Activities

**Description**

Represents interest in outdoor and nature-based activities.

**Examples**

- Hiking
- Trekking
- Waterfalls
- Beaches
- Wildlife Safaris
- National Parks
- Lakes & Rivers

**How it is learned**

- Travel history
- Activity choices

**Used by**

- Destination selection
- Activity recommendations

---

### Adventure Activities

**Description**

Represents interest in high-energy or thrill-based experiences.

**Examples**

- Scuba Diving
- Skiing
- Paragliding
- Ziplining
- Bungee Jumping
- Surfing

**How it is learned**

- Activity history
- Interview responses

**Used by**

- Experience recommendations

---

### Cultural Experiences

**Description**

Represents interest in immersive local experiences.

**Examples**

- Festivals
- Local Markets
- Cultural Performances
- Workshops
- Heritage Walks

**How it is learned**

- User behaviour
- Previous trips

**Used by**

- Activity recommendations

---

### Shopping Interests

**Description**

Represents the type of shopping experiences the traveler enjoys.

**Examples**

- Luxury Shopping
- Street Markets
- Souvenirs
- Local Crafts
- Fashion

**How it is learned**

- Previous itineraries
- User input

**Used by**

- Daily planning
- Recommendations

---

### Entertainment Preferences

**Description**

Represents preferred forms of entertainment during travel.

**Examples**

- Concerts
- Theatres
- Live Shows
- Cinemas
- Events

**How it is learned**

- User responses
- Travel history

**Used by**

- Activity planning

---

### Photography Spots Interest

**Description**

Represents interest in visually appealing or scenic locations specifically for photography.

**Examples**

- Viewpoints
- Sunrises / Sunsets
- Iconic Landmarks
- Hidden Scenic Spots

**How it is learned**

- Saved locations
- Itinerary changes
- Behaviour patterns

**Used by**

- Route planning
- Attraction prioritization

---

### Seasonal Experiences

**Description**

Represents interest in seasonal or time-specific experiences.

**Examples**

- Cherry Blossoms
- Snow
- Autumn Foliage
- Northern Lights
- Festivals

**How it is learned**

- Trip history
- User preferences

**Used by**

- Destination recommendations
- Travel timing

---

### Unique Experiences

**Description**

Represents the traveler’s interest in rare, unusual, or once-in-a-lifetime experiences.

**Examples**

- Hot Air Balloon Rides
- Desert Camps
- Glass Igloos
- Underwater Hotels
- Ice Hotels

**How it is learned**

- User behaviour
- Feedback

**Used by**

- Premium recommendations
- Decision Engine

---

### Guided vs Independent

**Description**

Represents whether the traveler prefers guided tours or independent exploration.

**Possible Values**

- Guided Tours
- Independent
- Mix

**How it is learned**

- Previous trips
- User input

**Used by**

- Activity planning
- Booking suggestions

---

## Design Principles

Experiences & Interests should:

- Directly influence itinerary creation.
- Reflect both explicit preferences and observed behavior.
- Be flexible across different trips and destinations.
- Prioritize experiences that align with the traveler’s personality and goals.
- Balance must-see attractions with personalized experiences.

The value of a trip is defined by the experiences it creates.

---

# Category 9 — Comfort & Accessibility

## Purpose

Comfort & Accessibility define the physical and situational conditions under which the traveler feels comfortable.

These attributes ensure that the itinerary avoids fatigue, discomfort, unsafe situations, or unsuitable environments.

This category acts as a safeguard, preventing negative travel experiences.

---

## Attributes

### Crowd Tolerance

**Description**

Represents how comfortable the traveler is with crowded places.

**Possible Values**

- Avoid Crowds
- Moderate
- Comfortable

**How it is learned**

- User input
- Behaviour patterns
- Feedback

**Used by**

- Attraction filtering
- Time optimization
- Route planning

---

### Weather Preference

**Description**

Represents preferred climate conditions for travel.

**Possible Values**

- Cold
- Moderate
- Warm
- No Preference

**How it is learned**

- Trip history
- User responses

**Used by**

- Destination recommendations
- Travel timing

---

### Temperature Sensitivity

**Description**

Represents how sensitive the traveler is to extreme weather conditions.

**Possible Values**

- Low (Flexible)
- Moderate
- High (Sensitive)

**How it is learned**

- User feedback
- Previous trips

**Used by**

- Destination filtering
- Activity planning

---

### Physical Activity Comfort

**Description**

Represents the traveler’s comfort with physically demanding activities.

**Possible Values**

- Low
- Moderate
- High

**How it is learned**

- Travel behaviour
- User input

**Used by**

- Activity recommendations
- Itinerary pacing

---

### Safety Sensitivity

**Description**

Represents how cautious the traveler is regarding safety, including neighborhoods, transport, and general travel risks.

**Possible Values**

- High (Very cautious)
- Moderate
- Low (Flexible)

**How it is learned**

- User input
- Previous choices

**Used by**

- Destination filtering
- Accommodation selection
- Route planning

---

### Cleanliness Expectation

**Description**

Represents how important cleanliness and hygiene are to the traveler.

**Possible Values**

- High
- Moderate
- Flexible

**How it is learned**

- User behaviour
- Feedback

**Used by**

- Accommodation filtering
- Food recommendations

---

### Noise Tolerance

**Description**

Represents how comfortable the traveler is with noisy environments.

**Possible Values**

- Low (Prefers quiet)
- Moderate
- High (Flexible)

**How it is learned**

- Accommodation choices
- Feedback

**Used by**

- Hotel recommendations
- Area selection

---

### Accessibility Needs

**Description**

Represents specific physical or logistical accessibility requirements during travel.

**Examples**

- Wheelchair access
- Elevator requirement
- Minimal walking routes
- Step-free access

**How it is learned**

- User input only

**Used by**

- Accommodation selection
- Route planning
- Activity filtering

---

### Energy Level

**Description**

Represents the traveler’s typical energy level during a trip.

**Possible Values**

- Low (Needs frequent rest)
- Moderate
- High (Active all day)

**How it is learned**

- Travel behaviour
- Itinerary adjustments

**Used by**

- Daily planning
- Activity scheduling

---

## Design Principles

Comfort & Accessibility should:

- Prevent physically or mentally exhausting itineraries.
- Adapt to the traveler’s real-world limits.
- Avoid unsafe or unsuitable recommendations.
- Balance exploration with well-being.
- Always prioritize the traveler’s safety and comfort.

A great trip is not just exciting.

It is also comfortable, safe, and sustainable for the traveler.

---

# Category 10 — Planning Behaviour

## Purpose

Planning Behaviour defines how the traveler approaches trip planning and decision-making.

These attributes determine how the AI should interact with the user, including how much information to provide, how many options to show, and how structured or flexible the planning process should be.

This category directly influences the AI’s communication style and decision support.

---

## Attributes

### Planning Style

**Description**

Represents how the traveler prefers to plan trips.

**Possible Values**

- Detailed Planner (Plans everything in advance)
- Balanced
- Spontaneous (Plans on the go)

**How it is learned**

- Interview responses
- User interactions
- Itinerary edits

**Used by**

- Itinerary Generator
- AI interaction style

---

### Decision Style

**Description**

Represents how the traveler makes decisions.

**Possible Values**

- Wants multiple options
- Prefers 2–3 curated options
- Wants one best recommendation

**How it is learned**

- User interactions
- Feedback

**Used by**

- Recommendation Engine
- AI responses

---

### Information Preference

**Description**

Represents how much detail the traveler wants before making a decision.

**Possible Values**

- Minimal (Short summaries)
- Moderate
- Detailed (Full explanations)

**How it is learned**

- User behaviour
- Interaction patterns

**Used by**

- AI responses
- Recommendation explanations

---

### Control Preference

**Description**

Represents how much control the traveler wants over the itinerary.

**Possible Values**

- Full Control (User decides everything)
- Shared Control (AI suggests, user edits)
- AI-Led (User trusts AI decisions)

**How it is learned**

- User behaviour
- Editing patterns

**Used by**

- Itinerary Generator
- Decision Engine

---

### Change Frequency

**Description**

Represents how often the traveler modifies plans.

**Possible Values**

- Rarely Changes
- Occasionally Adjusts
- Frequently Changes

**How it is learned**

- Itinerary edits
- User behaviour

**Used by**

- Flexibility in planning
- Real-time updates

---

### Decision Confidence

**Description**

Represents how confident the traveler feels while making travel decisions.

**Possible Values**

- Low (Needs guidance)
- Moderate
- High (Decisive)

**How it is learned**

- Interaction patterns
- Feedback

**Used by**

- AI tone
- Recommendation detail level

---

### Option Overload Tolerance

**Description**

Represents how many choices the traveler is comfortable evaluating.

**Possible Values**

- Low (Too many options cause stress)
- Moderate
- High (Enjoys exploring options)

**How it is learned**

- User behaviour
- Interaction patterns

**Used by**

- Recommendation Engine
- UI decisions

---

### Trust in AI

**Description**

Represents how much the traveler trusts AI-generated recommendations.

**Possible Values**

- Low (Needs validation)
- Moderate
- High (Trusts AI suggestions)

**How it is learned**

- User acceptance/rejection patterns
- Feedback

**Used by**

- Decision Engine
- Recommendation confidence

---

## Design Principles

Planning Behaviour should:

- Shape how the AI communicates, not just what it recommends.
- Adapt dynamically based on user interaction.
- Reduce decision fatigue.
- Build user trust over time.
- Personalize the planning experience beyond just recommendations.

The best plan is not the most optimal one.

It is the one the traveler feels confident and comfortable following.

---

# Category 11 — Travel Goals

## Purpose

Travel Goals define the purpose and intent behind a specific trip.

Unlike other categories that represent long-term traveler traits, Travel Goals are **trip-specific** and may change for each journey.

This category ensures that the itinerary aligns with the traveler’s current objective rather than only their general preferences.

---

## Attributes

### Primary Goal

**Description**

Represents the main purpose of the trip.

**Possible Values**

- Relaxation
- Adventure
- Exploration
- Cultural Experience
- Food & Culinary
- Shopping
- Wellness
- Spiritual
- Work / Business
- Celebration (e.g., birthday, honeymoon)
- Mixed

**How it is learned**

- User input at trip start
- Conversation

**Used by**

- Itinerary generation
- Activity prioritization
- Destination selection

---

### Secondary Goals

**Description**

Represents additional goals that complement the primary goal.

**Examples**

- Relaxation + Food
- Adventure + Photography
- Culture + Shopping

**How it is learned**

- Interview responses
- Conversation

**Used by**

- Activity balancing
- Itinerary design

---

### Trip Importance

**Description**

Represents how important this trip is to the traveler.

**Possible Values**

- Casual Trip
- Important Trip
- Once-in-a-Lifetime

**How it is learned**

- User input
- Conversation tone

**Used by**

- Budget flexibility
- Recommendation quality
- Decision Engine

---

### Occasion

**Description**

Represents if the trip is tied to a special event.

**Examples**

- Honeymoon
- Anniversary
- Birthday
- Graduation
- Family Trip
- Solo Reset

**How it is learned**

- User input
- Conversation

**Used by**

- Experience recommendations
- Personalization

---

### Travel Mood

**Description**

Represents the emotional intent behind the trip.

**Examples**

- Chill / Relaxed
- Energetic
- Romantic
- Reflective
- Fun / Social
- Productive

**How it is learned**

- Conversation
- User tone
- Input

**Used by**

- Itinerary pacing
- Activity selection
- AI tone

---

### Priority Focus

**Description**

Represents what the traveler values most during this specific trip.

**Possible Values**

- Experiences
- Comfort
- Budget
- Time Efficiency
- Flexibility

**How it is learned**

- User input
- Decision patterns

**Used by**

- Decision Engine
- Itinerary Generator

---

### Must-Have Experiences

**Description**

Represents experiences or places the traveler absolutely wants included.

**Examples**

- Visit Eiffel Tower
- See Northern Lights
- Try local street food
- Go scuba diving

**How it is learned**

- User input
- Saved items

**Used by**

- Itinerary constraints
- Planning engine

---

### Avoidances

**Description**

Represents things the traveler explicitly wants to avoid during the trip.

**Examples**

- Crowded places
- Long travel times
- Expensive restaurants
- Nightlife

**How it is learned**

- User input
- Feedback

**Used by**

- Filtering
- Itinerary generation

---

## Design Principles

Travel Goals should:

- Override general preferences when necessary.
- Be treated as high-priority inputs for planning.
- Be flexible and easy to update.
- Reflect the emotional and practical intent of the trip.
- Ensure that every recommendation aligns with the purpose of the journey.

The same traveler can have completely different goals for different trips.

Understanding the goal is essential to building the right experience.

---

# Category 12 — Learning & Inference

## Purpose

Learning & Inference define how the AI evolves its understanding of the traveler over time.

Instead of relying only on explicit user input, the system continuously observes behavior, interactions, and decisions to refine the Traveler Genome.

This enables deeper personalization without repeatedly asking the user the same questions.

---

## Core Concept

The AI learns from **signals**.

Every interaction is a signal.

These signals are used to update preferences, adjust scores, and improve future recommendations.

---

## Learning Sources

The AI learns from multiple sources:

### 1. Explicit Input

Information directly provided by the user.

**Examples**

- “I prefer budget hotels”
- “I don’t like crowded places”
- “I want a relaxing trip”

**Reliability**

High

---

### 2. Behavioural Signals

Observed actions taken by the user.

**Examples**

- Saving certain destinations
- Choosing specific restaurants
- Selecting certain hotels
- Editing itineraries

**Reliability**

Medium to High

---

### 3. Feedback

Direct or indirect feedback from the user.

**Examples**

- Liking/disliking recommendations
- Skipping suggestions
- Rating experiences

**Reliability**

High

---

### 4. Trip History

Patterns from completed trips.

**Examples**

- Frequently chosen destinations
- Repeated activity types
- Consistent travel styles

**Reliability**

High

---

### 5. Interaction Patterns

How the user interacts with the AI.

**Examples**

- Asking for more options
- Requesting detailed explanations
- Accepting first recommendation

**Reliability**

Medium

---

## Inference System

The AI uses these signals to infer preferences.

An inference is created when patterns are observed consistently over time.

---

### Example

User behavior:

- Saves 15 scenic viewpoints  
- Chooses sunset spots  
- Extends photography locations  

↓

Inference:

**Photography Interest = High**

---

## Updating the Genome

Attributes are updated gradually.

The AI should:

- Increase scores when consistent behavior is observed.
- Decrease scores when opposite behavior is observed.
- Avoid drastic changes based on a single interaction.

---

## Conflict Handling

Users may behave inconsistently.

The AI should:

- Prioritize recent behavior over older data.
- Use confidence scores to resolve conflicts.
- Ask clarifying questions when needed.

---

## Learning Speed

Not all attributes should update at the same rate.

### Fast Learning

- Food preferences
- Daily habits
- Planning behaviour

### Slow Learning

- Travel personality
- Budget behaviour
- Comfort preferences

---

## Explainability

Every inferred attribute should be explainable.

The AI should be able to answer:

**“Why do you think I prefer this?”**

This is achieved by storing evidence from past interactions.

---

## User Control

Users should be able to:

- View inferred preferences
- Edit or correct them
- Reset parts of their profile

The AI must respect user corrections immediately.

---

## Design Principles

Learning & Inference should:

- Minimize repeated questions
- Improve accuracy over time
- Avoid incorrect assumptions
- Adapt to changing preferences
- Maintain transparency and trust

The goal is not just to store data.

The goal is to **understand the traveler better with every interaction**.

---

# Category 13 — Confidence System

## Purpose

The Confidence System defines how certain the AI is about each attribute in the Traveler Genome.

It ensures that the AI does not over-rely on weak assumptions and knows when to personalize, when to suggest cautiously, and when to ask questions.

---

## Core Concept

Every inferred or learned attribute has a **confidence level**.

Confidence represents how reliable the AI believes that information is.

---

## Confidence Levels

Confidence is represented qualitatively or numerically.

**Examples**

- Low (0–40)
- Medium (40–75)
- High (75–100)

---

## How Confidence is Built

Confidence increases when:

- The same preference is observed repeatedly
- The user confirms a preference
- Behavior is consistent across multiple trips
- Feedback aligns with existing data

---

## How Confidence Decreases

Confidence decreases when:

- User behavior contradicts previous patterns
- Preferences change over time
- Data becomes outdated
- Signals are inconsistent

---

## Confidence by Source

Different learning sources contribute differently:

- Explicit Input → High confidence  
- Feedback → High confidence  
- Behaviour → Medium to high  
- Interaction patterns → Medium  

---

## Usage of Confidence

The AI uses confidence levels to decide how to act.

### High Confidence

- Personalize strongly
- Make decisive recommendations
- Reduce need for clarification

---

### Medium Confidence

- Personalize cautiously
- Offer options
- Provide explanations

---

### Low Confidence

- Ask clarifying questions
- Avoid strong assumptions
- Present diverse options

---

## Example

Attribute: Street Food Comfort

Value: Comfortable  
Confidence: 82  

**Reason**

- User selected street food in multiple trips  
- No negative feedback observed  

---

## Conflict Resolution

When conflicting signals exist:

- Use confidence scores to weigh preferences
- Prioritize more recent and consistent behavior
- Ask the user when uncertainty is high

---

## Transparency

The AI should be able to communicate uncertainty.

**Examples**

- “I think you might enjoy this based on your past trips.”
- “I’m not fully sure, so here are a few options.”

---

## User Control

Users should be able to:

- View confidence levels (optional UI)
- Correct incorrect assumptions
- Reset preferences

User corrections should immediately override confidence.

---

## Design Principles

The Confidence System should:

- Prevent overconfident recommendations
- Improve decision quality
- Build trust through transparency
- Encourage the AI to ask when unsure
- Adapt dynamically over time

Confidence is what makes the AI feel intelligent rather than rigid.

---

# Category 14 — Privacy & User Control

## Purpose

Privacy & User Control define how the traveler’s data is handled, protected, and controlled.

This category ensures that the user always remains in control of their information and that the AI operates transparently and responsibly.

Trust is essential for a system that learns from personal behavior and preferences.

---

## Core Principles

### User Ownership

The traveler fully owns their data.

All preferences, history, and inferences belong to the user and can be accessed or modified at any time.

---

### Transparency

The AI should clearly communicate:

- What it knows about the traveler  
- How it learned it  
- Why it is making certain recommendations  

There should be no hidden assumptions.

---

### Control

Users must be able to:

- View their Traveler Genome  
- Edit any preference  
- Correct incorrect assumptions  
- Reset parts of their profile  
- Delete their data  

---

### Consent

Sensitive data should only be stored with explicit user consent.

The AI must never infer or assume sensitive information without permission.

---

### Data Minimization

Only necessary data should be stored.

The system should avoid collecting or retaining irrelevant information.

---

### Security

User data should be securely stored and protected from unauthorized access.

---

## Levels of Data

### Basic Data

- Preferences
- Travel history
- Interaction patterns

Used for personalization.

---

### Sensitive Data

- Accessibility requirements
- Health-related needs
- Personal identifiers

Requires explicit consent.

---

## AI Responsibility

The AI should:

- Avoid making assumptions about sensitive topics  
- Ask permission when needed  
- Respect user corrections immediately  
- Never override user choices  

---

## User Trust Signals

The system should reinforce trust by:

- Explaining recommendations  
- Showing reasoning when asked  
- Allowing easy corrections  
- Being honest about uncertainty  

---

## Data Lifecycle

User data should support:

- Updates over time  
- Selective deletion  
- Full account reset  

The traveler should never feel locked into their past preferences.

---

## Design Principles

Privacy & User Control should:

- Build long-term trust  
- Empower the user  
- Ensure transparency  
- Protect sensitive data  
- Make the AI feel safe and reliable  

A powerful AI is only useful if the user trusts it.

Trust is built through control, transparency, and respect.

