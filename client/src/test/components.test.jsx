import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { LocationProvider } from '../context/LocationContext';
import {
  Badge,
  Button,
  Input,
  Modal,
  DestinationSearch,
  LocationPermissionButton,
  PlaceCard,
  HotelCard,
  FilterPanel,
  ChatMessage,
  ChatWindow,
  ItineraryDay,
  BudgetSummary,
  PopularDestinations,
} from '../components';

// Helper to wrap router links
function renderWithProviders(ui) {
  return render(
    <BrowserRouter>
      <LocationProvider>{ui}</LocationProvider>
    </BrowserRouter>
  );
}

describe('UI Primitives', () => {
  it('renders Badge with variants and sizes', () => {
    const { rerender } = render(<Badge variant="success">Active</Badge>);
    expect(screen.getByText('Active')).toBeInTheDocument();

    rerender(<Badge variant="danger" size="sm">Urgent</Badge>);
    expect(screen.getByText('Urgent')).toBeInTheDocument();
  });

  it('renders Button with variants and handles click', () => {
    const handleClick = vi.fn();
    render(
      <Button variant="primary" onClick={handleClick}>
        Explore Now
      </Button>
    );
    const btn = screen.getByText('Explore Now');
    fireEvent.click(btn);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders Button loading state correctly', () => {
    render(
      <Button variant="primary" isLoading>
        Saving...
      </Button>
    );
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('renders Input with label, placeholder, and error', () => {
    render(
      <Input
        label="Destination"
        placeholder="Enter city"
        error="Field is required"
      />
    );
    expect(screen.getByLabelText(/Destination/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter city')).toBeInTheDocument();
    expect(screen.getByText('Field is required')).toBeInTheDocument();
  });

  it('renders Modal when isOpen is true and triggers onClose', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Trip Details">
        <p>Modal content text</p>
      </Modal>
    );
    expect(screen.getByText('Trip Details')).toBeInTheDocument();
    expect(screen.getByText('Modal content text')).toBeInTheDocument();
    const closeBtn = screen.getByLabelText('Close modal');
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});

describe('Search and Location components', () => {
  it('renders DestinationSearch with input and Use My Location option', () => {
    renderWithProviders(<DestinationSearch placeholder="Search places..." />);
    const input = screen.getByPlaceholderText('Search places...');
    expect(input).toBeInTheDocument();

    fireEvent.focus(input);
    expect(screen.getByText(/Use My Current Location/i)).toBeInTheDocument();
  });

  it('renders LocationPermissionButton', () => {
    renderWithProviders(<LocationPermissionButton />);
    expect(screen.getByText(/Use My Location/i)).toBeInTheDocument();
  });
});

describe('Cards', () => {
  it('renders PlaceCard with badges, address, and details link', () => {
    const mockPlace = {
      id: 'place-1',
      name: 'Amber Fort',
      category: 'Heritage',
      description: 'Majestic hilltop fort in Jaipur with ornate courtyards.',
      address: 'Amer, Jaipur, Rajasthan',
      distance: 8.5,
      rating: 4.8,
      priceRange: '₹₹',
      demoData: false,
    };

    renderWithProviders(<PlaceCard place={mockPlace} />);
    expect(screen.getByText('Amber Fort')).toBeInTheDocument();
    expect(screen.getAllByText('Heritage')[0]).toBeInTheDocument();
    expect(screen.getByText('Amer, Jaipur, Rajasthan')).toBeInTheDocument();
    expect(screen.getByText('View Details')).toBeInTheDocument();
  });

  it('renders HotelCard with amenities, price estimate, and booking links', () => {
    const mockHotel = {
      id: 'hotel-1',
      name: 'Taj Lake Palace',
      propertyType: 'Heritage Resort',
      description: 'Luxury floating palace hotel on Lake Pichola.',
      address: 'Pichola, Udaipur, Rajasthan',
      rating: 4.9,
      reviewsCount: 320,
      priceEstimate: 38000,
      amenities: ['Free Wi-Fi', 'Swimming Pool', 'Restaurant', 'Free Parking'],
      externalUrl: 'https://example.com/taj-lake-palace',
    };

    renderWithProviders(<HotelCard hotel={mockHotel} />);
    expect(screen.getByText('Taj Lake Palace')).toBeInTheDocument();
    expect(screen.getAllByText('Heritage Resort')[0]).toBeInTheDocument();
    expect(screen.getByText('Wi-Fi')).toBeInTheDocument();
    expect(screen.getByText('Pool')).toBeInTheDocument();
    expect(screen.getByText('Book on Partner Site')).toBeInTheDocument();
  });
});

describe('FilterPanel', () => {
  it('renders FilterPanel categories and price filters', () => {
    const handleFilterChange = vi.fn();
    render(
      <FilterPanel
        filters={{ categories: ['Food & Nightlife'], minPrice: 1000 }}
        onFilterChange={handleFilterChange}
        totalResults={42}
      />
    );
    expect(screen.getAllByText('Filters')[0]).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Price Range (₹)')).toBeInTheDocument();
  });
});

describe('Chat Components', () => {
  it('renders ChatMessage for user and assistant with markdown', () => {
    const { rerender } = render(
      <ChatMessage
        message={{
          role: 'user',
          content: 'Hello TripNest!',
          timestamp: '2026-10-15T10:00:00Z',
        }}
      />
    );
    expect(screen.getByText('Hello TripNest!')).toBeInTheDocument();

    rerender(
      <ChatMessage
        message={{
          role: 'assistant',
          content: 'Here is **bold** text and:\n- Item 1\n- Item 2',
          timestamp: '2026-10-15T10:01:00Z',
        }}
      />
    );
    expect(screen.getByText('bold')).toBeInTheDocument();
    expect(screen.getByText('Item 1')).toBeInTheDocument();
  });

  it('renders ChatWindow empty state and suggested prompts', () => {
    const handleSend = vi.fn();
    render(
      <ChatWindow
        messages={[]}
        onSendMessage={handleSend}
        suggestedPrompts={['Plan 2 days in Jaipur']}
      />
    );
    expect(screen.getByText('Ask me anything about travel!')).toBeInTheDocument();
    const chip = screen.getByText('Plan 2 days in Jaipur');
    fireEvent.click(chip);
    expect(handleSend).toHaveBeenCalledWith('Plan 2 days in Jaipur');
  });
});

describe('ItineraryDay & BudgetSummary', () => {
  it('renders ItineraryDay sections (Morning, Afternoon, Evening)', () => {
    const mockDay = {
      day: 1,
      date: 'Oct 20, 2026',
      title: 'Old Delhi Heritage Walk',
      morning: [
        { id: 'act-1', name: 'Visit Red Fort', duration: '2 hrs', cost: 250, description: 'Explore historic Mughal fort.' }
      ],
      afternoon: [],
      evening: [],
    };

    render(<ItineraryDay day={mockDay} isEditing={true} />);
    expect(screen.getByText('Old Delhi Heritage Walk')).toBeInTheDocument();
    expect(screen.getByText('Visit Red Fort')).toBeInTheDocument();
    expect(screen.getByText('Morning')).toBeInTheDocument();
    expect(screen.getByText('Afternoon')).toBeInTheDocument();
    expect(screen.getByText('Evening')).toBeInTheDocument();
  });

  it('renders BudgetSummary with breakdown and status', () => {
    render(
      <BudgetSummary
        budget={20000}
        breakdown={{
          accommodation: 10000,
          food: 5000,
          transportation: 3000,
          activities: 1500,
          other: 500,
        }}
      />
    );
    expect(screen.getByText('Trip Budget Summary')).toBeInTheDocument();
    expect(screen.getByText(/Total Budget/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Accommodation/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/Food & Dining/i)[0]).toBeInTheDocument();
  });

  it('renders PopularDestinations with location and change location controls', () => {
    renderWithProviders(<PopularDestinations />);
    expect(screen.getByText('Popular Destinations')).toBeInTheDocument();
    expect(screen.getByText('Use My Location')).toBeInTheDocument();
    expect(screen.getByText('Change Location')).toBeInTheDocument();
  });
});
