const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Menu = require('./models/Menu');
const Admin = require('./models/Admin');
const Table = require('./models/Table');
const dotenv = require('dotenv');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tablebite')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error(err));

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
    price: 9.99,
    category: "Starters",
    image: "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Truffle Fries",
    description: "Crispy french fries tossed in truffle oil and parmesan cheese.",
    price: 6.99,
    category: "Sides",
    image: "https://images.unsplash.com/photo-1534080564583-6be75777b70a?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Chocolate Lava Cake",
    description: "Warm chocolate cake with a gooey molten center, served with vanilla ice cream.",
    price: 7.99,
    category: "Desserts",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80"
  },
  {
    name: "Iced Lemonade",
    description: "Freshly squeezed lemonade served over ice with a sprig of mint.",
    price: 3.99,
    category: "Drinks",
    image: "https://images.unsplash.com/photo-1523371054106-bbf80586c38c?auto=format&fit=crop&w=800&q=80"
  }
];

const seedDB = async () => {
  try {
    // Clear existing data
    await Menu.deleteMany({});
    await Admin.deleteMany({});
    
    // Drop tables collection to remove old unique indexes that might conflict
    try {
      await mongoose.connection.db.dropCollection('tables');
      console.log('✅ Tables collection dropped to clear old indexes');
    } catch (e) {
      // Collection might not exist, ignore
      await Table.deleteMany({});
    }

    // Create a demo admin
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('demo123', salt);

    const admin = new Admin({
      name: 'Demo Admin',
      email: 'admin@tablebite.com',
      password: hashedPassword,
      restaurantName: 'Table Bite Demo Restaurant'
    });
    await admin.save();
    console.log(`✅ Demo admin created — email: admin@tablebite.com | password: demo123`);

    // Seed menu items scoped to the demo admin's restaurant
    const menuWithRestaurant = sampleMenu.map(item => ({ ...item, restaurant: admin._id }));
    await Menu.insertMany(menuWithRestaurant);
    console.log(`✅ ${sampleMenu.length} menu items seeded for "${admin.restaurantName}"`);

    // Seed demo tables
    const tables = [1, 2, 3, 4].map(num => ({
      restaurant: admin._id,
      tableNumber: num,
      capacity: 4,
      qrCodeId: `TABLE_${num}` // Simpler ID for demo/testing
    }));
    await Table.insertMany(tables);
    console.log(`✅ 4 demo tables seeded with IDs: TABLE_1, TABLE_2, ...`);

    console.log('\n🎉 Database seeded successfully!');
    console.log('   Login at /admin/auth with: admin@tablebite.com / demo123');
  } catch (err) {
    console.error('❌ Seed error:', err.message);
  } finally {
    mongoose.connection.close();
  }
};

seedDB();
