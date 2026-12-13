const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Address = require('../models/Address');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const Review = require('../models/Review');

const daysAgoDate = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
};

const formatYMD = (date) => date.toISOString().slice(0, 10);

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('[Seed] Clearing existing ServiceHub collections...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Service.deleteMany({}),
      Address.deleteMany({}),
      Booking.deleteMany({}),
      Notification.deleteMany({}),
      Review.deleteMany({}),
    ]);

    console.log('[Seed] Creating users...');
    const admin = await User.create({
      name: 'Arjun Mehta',
      email: 'admin@servicehub.com',
      password: 'Admin@123',
      phone: '+91 98100 10001',
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&q=80',
      isActive: true,
    });

    const serviceBoys = await User.create([
      {
        name: 'Rohit Sharma',
        email: 'rohit.tech@servicehub.com',
        password: 'Worker@123',
        phone: '+91 98201 11001',
        role: 'service_boy',
        specialization: ['Electrician', 'Appliance Repair'],
        bio: 'Certified master electrician with 7+ years of residential wiring and smart panel experience.',
        rating: 4.9,
        totalRatings: 42,
        completedJobs: 128,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80',
      },
      {
        name: 'Amit Verma',
        email: 'amit.plumber@servicehub.com',
        password: 'Worker@123',
        phone: '+91 98201 11002',
        role: 'service_boy',
        specialization: ['Plumbing', 'Carpenter'],
        bio: 'Specialist in leak detection, concealed piping, bathroom fittings, and woodwork repairs.',
        rating: 4.8,
        totalRatings: 31,
        completedJobs: 96,
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80',
      },
      {
        name: 'Vikram Patel',
        email: 'vikram.ac@servicehub.com',
        password: 'Worker@123',
        phone: '+91 98201 11003',
        role: 'service_boy',
        specialization: ['AC Repair', 'Appliance Repair'],
        bio: 'HVAC & split AC technician experienced in jet-pump servicing, gas refilling, and inverter boards.',
        rating: 4.9,
        totalRatings: 54,
        completedJobs: 152,
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&q=80',
      },
      {
        name: 'Suresh Kumar',
        email: 'suresh.clean@servicehub.com',
        password: 'Worker@123',
        phone: '+91 98201 11004',
        role: 'service_boy',
        specialization: ['Home Cleaning', 'Painting'],
        bio: 'Deep cleaning & eco-friendly sanitization lead with attention to detail.',
        rating: 4.7,
        totalRatings: 25,
        completedJobs: 74,
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&q=80',
      },
    ]);

    const customers = await User.create([
      {
        name: 'Ananya Kapoor',
        email: 'ananya@example.com',
        password: 'Customer@123',
        phone: '+91 99100 22001',
        role: 'customer',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
      },
      {
        name: 'Rahul Deshmukh',
        email: 'rahul@example.com',
        password: 'Customer@123',
        phone: '+91 99100 22002',
        role: 'customer',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&q=80',
      },
      {
        name: 'Priya Nair',
        email: 'priya@example.com',
        password: 'Customer@123',
        phone: '+91 99100 22003',
        role: 'customer',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80',
      },
    ]);

    console.log('[Seed] Creating 7 categories...');
    const categories = await Category.create([
      {
        name: 'Electrician',
        slug: 'electrician',
        description: 'Switches, wiring, MCB panels, fans, and smart lighting installation',
        icon: 'zap',
        color: '#2563EB',
        sortOrder: 1,
      },
      {
        name: 'Plumbing',
        slug: 'plumbing',
        description: 'Tap repairs, pipe leaks, drain unclogging, and sanitary fittings',
        icon: 'droplets',
        color: '#0EA5E9',
        sortOrder: 2,
      },
      {
        name: 'AC Repair',
        slug: 'ac-repair',
        description: 'Split & window AC deep cleaning, gas refill, and compressor checks',
        icon: 'wind',
        color: '#06B6D4',
        sortOrder: 3,
      },
      {
        name: 'Home Cleaning',
        slug: 'home-cleaning',
        description: 'Full home deep cleaning, kitchen degreasing, and sofa sanitization',
        icon: 'sparkles',
        color: '#10B981',
        sortOrder: 4,
      },
      {
        name: 'Carpenter',
        slug: 'carpenter',
        description: 'Door hinges, furniture assembly, modular kitchen & wardrobe repairs',
        icon: 'hammer',
        color: '#F59E0B',
        sortOrder: 5,
      },
      {
        name: 'Painting',
        slug: 'painting',
        description: 'Interior wall painting, waterproof touch-ups, and texture finishes',
        icon: 'paintbrush',
        color: '#8B5CF6',
        sortOrder: 6,
      },
      {
        name: 'Appliance Repair',
        slug: 'appliance-repair',
        description: 'Washing machine, refrigerator, microwave, and RO purifier diagnostics',
        icon: 'wrench',
        color: '#EF4444',
        sortOrder: 7,
      },
    ]);

    const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

    console.log('[Seed] Creating services...');
    const services = await Service.create([
      {
        name: 'Complete Electrical Safety & Wiring Check',
        categoryId: catBySlug['electrician']._id,
        description:
          'Comprehensive home circuit inspection, MCB & earthing test, and replacement of up to 3 faulty switches or sockets by a licensed electrician.',
        price: 49,
        durationMinutes: 60,
        image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&q=80',
        features: ['MCB & earthing diagnostics', 'Up to 3 switch replacements', '30-day service warranty'],
        isPopular: true,
        isRecommended: true,
        rating: 4.9,
        reviewCount: 64,
      },
      {
        name: 'Ceiling Fan & Smart Light Installation',
        categoryId: catBySlug['electrician']._id,
        description:
          'Safe mounting and balancing of ceiling fans, chandeliers, or smart LED fixtures with clean concealed wiring.',
        price: 35,
        durationMinutes: 45,
        image: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=800&q=80',
        features: ['Vibration-free mounting', 'Regulator setup', 'Post-install safety check'],
        isPopular: false,
        isRecommended: true,
        rating: 4.8,
        reviewCount: 29,
      },
      {
        name: 'Leakage Fix & Bathroom Tap Replacement',
        categoryId: catBySlug['plumbing']._id,
        description:
          'Quick diagnosis and sealing of pipe leaks, mixer tap replacements, and angle valve installations using Teflon & precision seals.',
        price: 45,
        durationMinutes: 60,
        image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=800&q=80',
        features: ['Leak pressure test', 'Tap/valve installation', 'Clean workspace guarantee'],
        isPopular: true,
        isRecommended: false,
        rating: 4.8,
        reviewCount: 41,
      },
      {
        name: 'Kitchen Sink & Drain Unclogging',
        categoryId: catBySlug['plumbing']._id,
        description:
          'High-pressure drain clearing, P-trap cleaning, and odor elimination for blocked kitchen or bathroom lines.',
        price: 39,
        durationMinutes: 45,
        image: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=800&q=80',
        features: ['Zero-damage snake clearing', 'Trap seal check', 'Sanitization finish'],
        isPopular: false,
        isRecommended: true,
        rating: 4.7,
        reviewCount: 18,
      },
      {
        name: 'Split AC Foam-Jet Deep Service',
        categoryId: catBySlug['ac-repair']._id,
        description:
          'Complete indoor & outdoor AC jet-pump wash, coil foam treatment, drain line flush, and cooling performance calibration.',
        price: 69,
        durationMinutes: 75,
        image: 'https://images.unsplash.com/photo-1635424710928-0544e8512eae?w=800&q=80',
        features: ['Anti-drip protective jacket', 'Filter & evaporator wash', 'Airflow & temp check'],
        isPopular: true,
        isRecommended: true,
        rating: 4.9,
        reviewCount: 92,
      },
      {
        name: 'AC Gas Refill & Cooling Diagnostics',
        categoryId: catBySlug['ac-repair']._id,
        description:
          'Nitrogen leak testing, vacuuming, and precision R32/R410A refrigerant top-up to restore peak cooling efficiency.',
        price: 99,
        durationMinutes: 90,
        image: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=800&q=80',
        features: ['Nitrogen pressure test', 'Digital manifold charging', '60-day cooling warranty'],
        isPopular: true,
        isRecommended: false,
        rating: 4.8,
        reviewCount: 37,
      },
      {
        name: 'Full 2BHK Deep Home Cleaning',
        categoryId: catBySlug['home-cleaning']._id,
        description:
          'Top-to-bottom machine scrubbing, kitchen degreasing, bathroom descaling, window tracks, and hospital-grade sanitization.',
        price: 129,
        durationMinutes: 180,
        image: 'https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?w=800&q=80',
        features: ['Eco-safe disinfectants', '2-person trained crew', 'Kitchen & bath descaling'],
        isPopular: true,
        isRecommended: true,
        rating: 4.9,
        reviewCount: 78,
      },
      {
        name: 'Sofa & Upholstery Steam Shampooing',
        categoryId: catBySlug['home-cleaning']._id,
        description:
          'Deep vacuum extraction and fabric-safe foam shampooing for 5-seater sofas to remove stains, dust mites, and odors.',
        price: 59,
        durationMinutes: 75,
        image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80',
        features: ['HEPA dry vacuum', 'Fabric-safe foam wash', 'Fast-dry extraction'],
        isPopular: false,
        isRecommended: true,
        rating: 4.7,
        reviewCount: 24,
      },
      {
        name: 'Furniture Assembly & Hinge Alignment',
        categoryId: catBySlug['carpenter']._id,
        description:
          'Precision assembly of beds, wardrobes, study desks, and soft-close hinge replacement for sagging cabinet doors.',
        price: 55,
        durationMinutes: 90,
        image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800&q=80',
        features: ['Laser-level alignment', 'Heavy-duty anchors', 'Hardware tightening'],
        isPopular: false,
        isRecommended: true,
        rating: 4.8,
        reviewCount: 33,
      },
      {
        name: 'Door Lock & Latch Replacement',
        categoryId: catBySlug['carpenter']._id,
        description:
          'Installation or repair of mortise locks, smart door latches, and wooden door planing for smooth closing.',
        price: 42,
        durationMinutes: 60,
        image: 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=800&q=80',
        features: ['Clean chisel mortising', 'Key alignment check', 'Frame reinforcement'],
        isPopular: false,
        isRecommended: false,
        rating: 4.7,
        reviewCount: 19,
      },
      {
        name: 'Accent Wall & Room Touch-Up Painting',
        categoryId: catBySlug['painting']._id,
        description:
          'Putty patching, primer coat, and 2 coats of low-VOC washable emulsion paint for a crisp, spotless wall refresh.',
        price: 149,
        durationMinutes: 240,
        image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=800&q=80',
        features: ['Floor & furniture masking', 'Low-VOC premium finish', 'Post-paint cleanup'],
        isPopular: true,
        isRecommended: false,
        rating: 4.8,
        reviewCount: 22,
      },
      {
        name: 'Washing Machine Drum & Motor Repair',
        categoryId: catBySlug['appliance-repair']._id,
        description:
          'Complete diagnostics for front-load and top-load washing machines including drain pump, inlet valve, and spin errors.',
        price: 55,
        durationMinutes: 60,
        image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=800&q=80',
        features: ['Error code diagnostics', 'OEM spare compatibility', '90-day repair warranty'],
        isPopular: true,
        isRecommended: true,
        rating: 4.8,
        reviewCount: 46,
      },
      {
        name: 'Refrigerator Cooling & Thermostat Service',
        categoryId: catBySlug['appliance-repair']._id,
        description:
          'Troubleshooting freezer icing, compressor relay issues, and thermostat calibration for single & double-door fridges.',
        price: 52,
        durationMinutes: 60,
        image: 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=800&q=80',
        features: ['Relay & overload check', 'Door gasket inspection', 'Temperature calibration'],
        isPopular: false,
        isRecommended: true,
        rating: 4.7,
        reviewCount: 28,
      },
    ]);

    console.log('[Seed] Creating addresses...');
    const addresses = await Address.create([
      {
        userId: customers[0]._id,
        label: 'Home',
        fullName: 'Ananya Kapoor',
        phone: '+91 99100 22001',
        street: '42 Maplewood Residency, Indiranagar',
        apartment: 'Apt 4B, Tower 2',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        landmark: 'Near Metro Station',
        latitude: 12.9784,
        longitude: 77.6408,
        isDefault: true,
      },
      {
        userId: customers[0]._id,
        label: 'Work',
        fullName: 'Ananya Kapoor',
        phone: '+91 99100 22001',
        street: '88 Prestige Tech Park, Outer Ring Rd',
        apartment: 'Floor 6, Wing A',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560103',
        landmark: 'Bellandur Gate',
        latitude: 12.9279,
        longitude: 77.6762,
        isDefault: false,
      },
      {
        userId: customers[1]._id,
        label: 'Home',
        fullName: 'Rahul Deshmukh',
        phone: '+91 99100 22002',
        street: '19 Green Park Enclave, Koramangala 4th Block',
        apartment: '2nd Floor',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560034',
        landmark: 'Opposite BDA Complex',
        latitude: 12.9352,
        longitude: 77.6245,
        isDefault: true,
      },
      {
        userId: customers[2]._id,
        label: 'Home',
        fullName: 'Priya Nair',
        phone: '+91 99100 22003',
        street: '105 Palm Meadows, Whitefield',
        apartment: 'Villa 14',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560066',
        landmark: 'Near Forum Value Mall',
        latitude: 12.9698,
        longitude: 77.7499,
        isDefault: true,
      },
    ]);

    console.log('[Seed] Creating realistic bookings across workflow statuses...');
    const todayStr = formatYMD(new Date());
    const tomorrowStr = formatYMD(daysAgoDate(-1));

    const makeSnapshot = (addr) => ({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      apartment: addr.apartment,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      landmark: addr.landmark,
      latitude: addr.latitude,
      longitude: addr.longitude,
      fullAddress: [addr.apartment, addr.street, addr.landmark, addr.city, addr.state, addr.postalCode]
        .filter(Boolean)
        .join(', '),
    });

    const bookingsPayload = [
      {
        bookingCode: 'SH-10421',
        customerId: customers[1]._id,
        serviceId: services[4]._id, // Split AC
        serviceBoyId: serviceBoys[2]._id, // Vikram
        addressId: addresses[2]._id,
        address: makeSnapshot(addresses[2]),
        scheduledDate: formatYMD(daysAgoDate(5)),
        scheduledTime: '10:00 AM',
        price: services[4].price,
        instructions: 'Master bedroom AC is dripping slightly.',
        status: 'completed',
        paymentStatus: 'paid',
        completedAt: daysAgoDate(5),
        isReviewed: true,
        createdAt: daysAgoDate(6),
        updatedAt: daysAgoDate(5),
        statusHistory: [
          { status: 'pending', changedBy: customers[1]._id, role: 'customer', note: 'Booking placed', timestamp: daysAgoDate(6) },
          { status: 'assigned', changedBy: admin._id, role: 'admin', note: 'Assigned to Vikram Patel', timestamp: daysAgoDate(6) },
          { status: 'accepted', changedBy: serviceBoys[2]._id, role: 'service_boy', note: 'Accepted job', timestamp: daysAgoDate(5) },
          { status: 'on_the_way', changedBy: serviceBoys[2]._id, role: 'service_boy', note: 'On the way', timestamp: daysAgoDate(5) },
          { status: 'in_progress', changedBy: serviceBoys[2]._id, role: 'service_boy', note: 'Work started', timestamp: daysAgoDate(5) },
          { status: 'completed', changedBy: serviceBoys[2]._id, role: 'service_boy', note: 'Completed & cash collected', timestamp: daysAgoDate(5) },
        ],
      },
      {
        bookingCode: 'SH-10422',
        customerId: customers[1]._id,
        serviceId: services[0]._id, // Electrical safety
        serviceBoyId: serviceBoys[0]._id, // Rohit
        addressId: addresses[2]._id,
        address: makeSnapshot(addresses[2]),
        scheduledDate: formatYMD(daysAgoDate(3)),
        scheduledTime: '02:00 PM',
        price: services[0].price,
        instructions: 'Hallway dimmer switch sparks occasionally.',
        status: 'completed',
        paymentStatus: 'paid',
        completedAt: daysAgoDate(3),
        isReviewed: true,
        createdAt: daysAgoDate(4),
        updatedAt: daysAgoDate(3),
        statusHistory: [
          { status: 'pending', changedBy: customers[1]._id, role: 'customer', note: 'Booking placed', timestamp: daysAgoDate(4) },
          { status: 'assigned', changedBy: admin._id, role: 'admin', note: 'Assigned to Rohit Sharma', timestamp: daysAgoDate(4) },
          { status: 'completed', changedBy: serviceBoys[0]._id, role: 'service_boy', note: 'Completed', timestamp: daysAgoDate(3) },
        ],
      },
      {
        bookingCode: 'SH-10423',
        customerId: customers[2]._id,
        serviceId: services[6]._id, // Deep Home Cleaning
        serviceBoyId: serviceBoys[3]._id, // Suresh
        addressId: addresses[3]._id,
        address: makeSnapshot(addresses[3]),
        scheduledDate: formatYMD(daysAgoDate(2)),
        scheduledTime: '09:30 AM',
        price: services[6].price,
        instructions: 'Focus on kitchen chimney area and balcony glass.',
        status: 'completed',
        paymentStatus: 'paid',
        completedAt: daysAgoDate(2),
        isReviewed: true,
        createdAt: daysAgoDate(3),
        updatedAt: daysAgoDate(2),
        statusHistory: [
          { status: 'pending', changedBy: customers[2]._id, role: 'customer', note: 'Booking placed', timestamp: daysAgoDate(3) },
          { status: 'completed', changedBy: serviceBoys[3]._id, role: 'service_boy', note: 'Completed', timestamp: daysAgoDate(2) },
        ],
      },
      {
        bookingCode: 'SH-10424',
        customerId: customers[0]._id,
        serviceId: services[2]._id, // Plumbing leak
        serviceBoyId: null,
        addressId: addresses[0]._id,
        address: makeSnapshot(addresses[0]),
        scheduledDate: todayStr,
        scheduledTime: '11:30 AM',
        price: services[2].price,
        instructions: 'Call on arrival at security gate.',
        status: 'pending',
        paymentStatus: 'pending',
        createdAt: daysAgoDate(1),
        updatedAt: new Date(),
        statusHistory: [
          { status: 'pending', changedBy: customers[0]._id, role: 'customer', note: 'Booking placed', timestamp: daysAgoDate(1) },
        ],
      },
      {
        bookingCode: 'SH-10425',
        customerId: customers[1]._id,
        serviceId: services[11]._id, // Washing machine
        serviceBoyId: null,
        addressId: addresses[2]._id,
        address: makeSnapshot(addresses[2]),
        scheduledDate: todayStr,
        scheduledTime: '03:00 PM',
        price: services[11].price,
        instructions: 'Front load machine showing E20 drain error.',
        status: 'pending',
        paymentStatus: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        statusHistory: [
          { status: 'pending', changedBy: customers[1]._id, role: 'customer', note: 'Booking placed' },
        ],
      },
      {
        bookingCode: 'SH-10426',
        customerId: customers[2]._id,
        serviceId: services[5]._id, // AC Gas refill
        serviceBoyId: null,
        addressId: addresses[3]._id,
        address: makeSnapshot(addresses[3]),
        scheduledDate: todayStr,
        scheduledTime: '04:30 PM',
        price: services[5].price,
        instructions: 'Guest room AC blowing warm air.',
        status: 'confirmed',
        paymentStatus: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        statusHistory: [
          { status: 'pending', changedBy: customers[2]._id, role: 'customer', note: 'Booking placed' },
          { status: 'confirmed', changedBy: admin._id, role: 'admin', note: 'Booking confirmed' },
        ],
      },
      {
        bookingCode: 'SH-10427',
        customerId: customers[0]._id,
        serviceId: services[8]._id, // Carpenter
        serviceBoyId: null,
        addressId: addresses[1]._id,
        address: makeSnapshot(addresses[1]),
        scheduledDate: tomorrowStr,
        scheduledTime: '10:00 AM',
        price: services[8].price,
        instructions: 'Two office cabinet hinges need soft-close replacement.',
        status: 'pending',
        paymentStatus: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        statusHistory: [
          { status: 'pending', changedBy: customers[0]._id, role: 'customer', note: 'Booking placed' },
        ],
      },
      {
        bookingCode: 'SH-10428',
        customerId: customers[1]._id,
        serviceId: services[10]._id, // Painting
        serviceBoyId: null,
        addressId: addresses[2]._id,
        address: makeSnapshot(addresses[2]),
        scheduledDate: tomorrowStr,
        scheduledTime: '01:00 PM',
        price: services[10].price,
        instructions: 'Living room accent wall in warm slate.',
        status: 'confirmed',
        paymentStatus: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        statusHistory: [
          { status: 'pending', changedBy: customers[1]._id, role: 'customer', note: 'Booking placed' },
          { status: 'confirmed', changedBy: admin._id, role: 'admin', note: 'Booking confirmed' },
        ],
      },
    ];

    const createdBookings = await Booking.insertMany(bookingsPayload);

    console.log('[Seed] Creating reviews & complaints...');
    await Review.create([
      {
        bookingId: createdBookings[0]._id,
        customerId: customers[0]._id,
        serviceId: services[4]._id,
        serviceBoyId: serviceBoys[2]._id,
        rating: 5,
        comment: 'Vikram arrived on time, used protective cover, and the AC is cooling like brand new!',
        isComplaint: false,
        complaintStatus: 'none',
      },
      {
        bookingId: createdBookings[1]._id,
        customerId: customers[1]._id,
        serviceId: services[0]._id,
        serviceBoyId: serviceBoys[0]._id,
        rating: 5,
        comment: 'Very thorough electrical inspection and clean wiring work.',
        isComplaint: false,
        complaintStatus: 'none',
      },
      {
        bookingId: createdBookings[2]._id,
        customerId: customers[2]._id,
        serviceId: services[6]._id,
        serviceBoyId: serviceBoys[3]._id,
        rating: 3,
        comment: 'Cleaning was good overall, though the balcony glass streak needed a second wipe.',
        isComplaint: true,
        complaintStatus: 'open',
      },
    ]);

    console.log('[Seed] Creating sample notifications...');
    await Notification.create([
      {
        userId: customers[0]._id,
        title: 'Booking Placed',
        message: 'Your Plumbing booking SH-10424 is awaiting admin confirmation and technician assignment.',
        type: 'booking_placed',
        bookingId: createdBookings[3]._id,
        isRead: false,
      },
      {
        userId: admin._id,
        title: 'New Booking Received',
        message: 'Ananya Kapoor placed booking SH-10427 awaiting assignment.',
        type: 'booking_placed',
        bookingId: createdBookings[6]._id,
        isRead: false,
      },
    ]);

    console.log('[Seed] Completed successfully!');
    console.log('--- Demo Credentials ---');
    console.log('Admin:       admin@servicehub.com / Admin@123');
    console.log('Service Boy: rohit.tech@servicehub.com / Worker@123');
    console.log('Service Boy: amit.plumber@servicehub.com / Worker@123');
    console.log('Customer:    ananya@example.com / Customer@123');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Failed:', error);
    process.exit(1);
  }
};

seedDatabase();
