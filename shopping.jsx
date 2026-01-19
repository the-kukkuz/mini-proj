// Shopping Service Module

// Product catalog
export const productCatalog = {
  Electronics: {
    'Wireless Headphones': { price: 149.99, stock: 25, rating: 4.8 },
    'Smart Watch': { price: 299.99, stock: 18, rating: 4.6 },
    'USB-C Cable': { price: 19.99, stock: 100, rating: 4.9 },
    'Phone Case': { price: 34.99, stock: 45, rating: 4.5 },
    'Portable Charger': { price: 59.99, stock: 30, rating: 4.7 }
  },
  Fashion: {
    'Cotton T-Shirt': { price: 29.99, stock: 60, rating: 4.6 },
    'Denim Jeans': { price: 89.99, stock: 40, rating: 4.7 },
    'Leather Jacket': { price: 249.99, stock: 15, rating: 4.8 },
    'Running Shoes': { price: 129.99, stock: 35, rating: 4.5 },
    'Winter Scarf': { price: 39.99, stock: 50, rating: 4.4 }
  },
  'Home & Garden': {
    'LED Desk Lamp': { price: 69.99, stock: 22, rating: 4.7 },
    'Coffee Maker': { price: 99.99, stock: 18, rating: 4.6 },
    'Plant Pot': { price: 24.99, stock: 80, rating: 4.3 },
    'Bed Sheets Set': { price: 79.99, stock: 25, rating: 4.8 },
    'Bath Towel': { price: 19.99, stock: 120, rating: 4.5 }
  },
  'Books & Media': {
    'Programming Book': { price: 49.99, stock: 15, rating: 4.9 },
    'Sci-Fi Novel': { price: 16.99, stock: 50, rating: 4.7 },
    'Cookbook': { price: 34.99, stock: 20, rating: 4.6 },
    'Movie DVD Set': { price: 29.99, stock: 10, rating: 4.4 },
    'Magazine Subscription': { price: 9.99, stock: 999, rating: 4.5 }
  },
  'Sports & Outdoors': {
    'Yoga Mat': { price: 34.99, stock: 40, rating: 4.6 },
    'Dumbbell Set': { price: 89.99, stock: 12, rating: 4.8 },
    'Bicycle': { price: 399.99, stock: 8, rating: 4.7 },
    'Tennis Racket': { price: 149.99, stock: 10, rating: 4.5 },
    'Camping Tent': { price: 199.99, stock: 6, rating: 4.9 }
  }
};

// Shopping cart management
export const defaultCart = {
  items: [],
  subtotal: 0,
  tax: 0,
  total: 0,
  lastUpdated: new Date()
};

// Search for products
export function searchProducts(query) {
  const lowerQuery = query.toLowerCase();
  const results = [];
  
  for (const [category, products] of Object.entries(productCatalog)) {
    for (const [productName, details] of Object.entries(products)) {
      if (productName.toLowerCase().includes(lowerQuery) || category.toLowerCase().includes(lowerQuery)) {
        results.push({
          name: productName,
          category,
          ...details
        });
      }
    }
  }
  
  return results;
}

// Get products by category
export function getProductsByCategory(category) {
  const categoryKey = Object.keys(productCatalog).find(cat => 
    cat.toLowerCase() === category.toLowerCase()
  );
  
  if (!categoryKey) {
    return { found: false, products: [] };
  }
  
  return {
    found: true,
    category: categoryKey,
    products: Object.entries(productCatalog[categoryKey]).map(([name, details]) => ({
      name,
      ...details
    }))
  };
}

// Validate order
export function validateOrder(orderId) {
  if (!orderId || orderId.trim().length === 0) {
    return { valid: false, error: 'Order ID is required' };
  }
  
  // Simulate order lookup
  const validOrders = ['ORD-2025001', 'ORD-2025002', 'ORD-2025003'];
  const isValid = validOrders.includes(orderId.toUpperCase());
  
  if (!isValid) {
    return { valid: false, error: 'Order not found. Please check the order ID.' };
  }
  
  return { valid: true, orderId: orderId.toUpperCase() };
}

// Get product recommendations
export function getRecommendations(purchaseHistory = []) {
  const recommendations = [];
  const allProducts = [];
  
  for (const [category, products] of Object.entries(productCatalog)) {
    for (const [name, details] of Object.entries(products)) {
      allProducts.push({ name, category, ...details });
    }
  }
  
  // Return top-rated products
  return allProducts
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 5);
}

// Shopping workflow handler
export function handleShoppingWorkflow(message, context) {
  if (!message || !message.trim()) {
    return {
      response: 'Welcome to our shopping service! What are you looking for today?',
      suggestions: ['Browse Categories', 'Search Products', 'Track Order', 'View Cart', 'Special Offers'],
      requiresInfo: true,
      activityContext: { activity: null, stage: 'initial' }
    };
  }
  
  const lowerMessage = message.toLowerCase();
  
  // Handle browse/browse categories
  if (lowerMessage.includes('browse') || lowerMessage.includes('category') || lowerMessage.includes('categories')) {
    const categories = Object.keys(productCatalog);
    return {
      response: `Browse our product categories:\n\n${categories.map((cat, i) => `${i + 1}. ${cat}`).join('\n')}\n\nWhich category interests you?`,
      suggestions: categories,
      requiresInfo: true,
      activityContext: { activity: 'Browse Products', stage: 'select-category' }
    };
  }
  
  // Handle track order
  if (lowerMessage.includes('track') || lowerMessage.includes('order status')) {
    return {
      response: 'I can help you track your order! Please provide your Order ID (e.g., ORD-2025001).',
      suggestions: ['Provide Order ID', 'Browse Products', 'Back to Menu'],
      requiresInfo: true,
      activityContext: { activity: 'Track Order', stage: 'enter-order-id' }
    };
  }
  
  // Handle returns
  if (lowerMessage.includes('return') || lowerMessage.includes('refund')) {
    return {
      response: 'I can help you with returns or refunds. Please provide your Order ID to check return eligibility.',
      suggestions: ['Provide Order ID', 'Return Policy', 'Back to Menu'],
      requiresInfo: true,
      activityContext: { activity: 'Returns', stage: 'enter-order-id' }
    };
  }
  
  // Check if message is a category name
  const categoryMatch = Object.keys(productCatalog).find(cat => 
    lowerMessage.includes(cat.toLowerCase()) || cat.toLowerCase().includes(lowerMessage)
  );
  
  if (categoryMatch) {
    const categoryData = getProductsByCategory(categoryMatch);
    const productsList = categoryData.products
      .map(p => `• ${p.name} - $${p.price} (Rating: ${p.rating}⭐, Stock: ${p.stock})`)
      .join('\n');
    
    return {
      response: `Great! Here are our ${categoryMatch} products:\n\n${productsList}\n\nWhich product interests you?`,
      suggestions: categoryData.products.map(p => p.name),
      requiresInfo: true,
      activityContext: {
        activity: 'Browse Products',
        category: categoryMatch,
        stage: 'select-product',
        products: categoryData.products
      }
    };
  }
  
  // Search for products
  const searchResults = searchProducts(message);
  if (searchResults.length > 0) {
    const resultsList = searchResults
      .slice(0, 5)
      .map(p => `• ${p.name} (${p.category}) - $${p.price}`)
      .join('\n');
    
    return {
      response: `I found ${searchResults.length} matching product${searchResults.length !== 1 ? 's' : ''}:\n\n${resultsList}`,
      suggestions: searchResults.slice(0, 5).map(p => p.name),
      requiresInfo: true,
      activityContext: {
        activity: 'Search Products',
        query: message,
        stage: 'search-results',
        results: searchResults
      }
    };
  }
  
  // Handle view cart
  if (lowerMessage.includes('cart') || lowerMessage.includes('checkout')) {
    return {
      response: 'Your shopping cart is currently empty. Would you like to browse our products to add items?',
      suggestions: ['Browse Categories', 'Search Products', 'View Recommendations'],
      requiresInfo: false,
      activityContext: { activity: 'View Cart', stage: 'empty-cart' }
    };
  }
  
  // Default response
  return {
    response: 'I can help you find products, track orders, or manage returns. What would you like to do?',
    suggestions: ['Browse Categories', 'Search Products', 'Track Order', 'View Cart', 'Returns'],
    requiresInfo: true,
    activityContext: { activity: null, stage: 'initial' }
  };
}
