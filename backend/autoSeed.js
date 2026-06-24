const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Admin = require('./models/Admin');
const Menu = require('./models/Menu');
const Table = require('./models/Table');

const sampleMenu = [
  {
    name: "Classic Cheeseburger",
    description: "Juicy beef patty with melted cheddar, lettuce, tomato, and our signature sauce.",
    price: 12.99,
    category: "Mains",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Margherita Pizza",
    description: "Fresh tomatoes, mozzarella cheese, and basil on a crispy thin crust.",
    price: 14.50,
    category: "Mains",
    image: "https://images.unsplash.com/photo-1604068549290-dea0e4a30536?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Caesar Salad",
    description: "Crisp romaine lettuce, parmesan cheese, croutons, and Caesar dressing.",
    price: 9.9_9,
    category: "Starters",
    image: "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Truffle Fries",
    description: "Crispy french fries tossed in truffle oil and parmesan cheese.",
    price: 6.9_9,
    category: "Sides",
    image: "https://images.unsplash.com/photo-1534080564583-6be75777b70a?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Chocolate Lava Cake",
    description: "Warm chocolate cake with a molten center, served with vanilla ice cream.",
    price: 7.9_9,
    category: "Desserts",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Iced Lemonade",
    description: "Freshly squeezed lemonade served over ice with a sprig of mint.",
    price: 3.9_9,
    category: "Drinks",
    image: "https://images.unsplash.com/photo-1523371054106-bbf80586c38c?auto=format&fit=crop&w=800&q=80"
  }
];

const autoSeed = async () => {
  try {
    console.log('Checking database for required sample tables (TABLE_1, TABLE_2, TABLE_3)...');
    const table1 = await Table.findOne({ qrCodeId: 'TABLE_1' });
    const table2 = await Table.findOne({ qrCodeId: 'TABLE_2' });
    const table3 = await Table.findOne({ qrCodeId: 'TABLE_3' });

    if (!table1 || !table2 || !table3) {
      console.log('Sample tables missing. Initiating automatic seeding...');
      
      let admin = await Admin.findOne({ email: 'admin@tablebite.com' });
      if (!admin) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('demo123', salt);
        admin = new Admin({
          name: 'Demo Admin',
          email: 'admin@tablebite.com',
          password: hashedPassword,
          restaurantName: 'Table Bite Demo Restaurant',
          businessId: 'BIZ_DEMO_123'
        });
        await admin.save();
        console.log('Demo admin created: admin@tablebite.com');
      } else if (!admin.businessId) {
        admin.businessId = 'BIZ_DEMO_123';
        await admin.save();
      }

      const User = require('./models/User');
      let kitchenStaff = await User.findOne({ email: 'kitchen@tablebite.com' });
      if (!kitchenStaff) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('demo123', salt);
        kitchenStaff = new User({
          name: 'Demo Kitchen Staff',
          username: 'kitchen@tablebite.com',
          email: 'kitchen@tablebite.com',
          password: hashedPassword,
          role: 'kitchen',
          businessId: 'BIZ_DEMO_123',
          restaurant: admin._id
        });
        await kitchenStaff.save();
        console.log('Demo kitchen staff created: kitchen@tablebite.com (BIZ_DEMO_123)');
      }

      const existingMenuCount = await Menu.countDocuments({ restaurant: admin._id });
      if (existingMenuCount === 0) {
        const menuWithRestaurant = sampleMenu.map(item => ({ ...item, restaurant: admin._id }));
        await Menu.insertMany(menuWithRestaurant);
        console.log('Sample menu items seeded.');
      }

      const tablesToSeed = [
        { num: 1, id: 'TABLE_1' },
        { num: 2, id: 'TABLE_2' },
        { num: 3, id: 'TABLE_3' }
      ];

      for (const t of tablesToSeed) {
        const exists = await Table.findOne({ qrCodeId: t.id });
        if (!exists) {
          await Table.create({
            restaurant: admin._id,
            tableNumber: t.num,
            capacity: 4,
            qrCodeId: t.id
          });
          console.log(`Seeded table: ${t.id}`);
        }
      }
      console.log('Automatic seeding completed successfully!');
    } else {
      console.log('Sample tables (TABLE_1, TABLE_2, TABLE_3) already exist. No seeding needed.');
    }
  } catch (err) {
    console.error('Auto-seed error:', err.message);
  }
};

module.exports = autoSeed;
