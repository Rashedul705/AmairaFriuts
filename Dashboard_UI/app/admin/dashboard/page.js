'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  amountDueCod,
  deliveryChargeLabel,
  dhakaDateKey,
  formatAddress,
  formatDhakaDateTime,
  isUnpaidCod,
  normalizeStoreInfo,
  orderStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
} from '@/lib/orderDisplay';

const CATEGORIES = [
  "Mango (আম)",
  "Dried Mango (শুকনো আম)",
  "Black Garlic (ব্ল্যাক গার্লিক)"
];

const BRANDS = [
  "Amaira Fruits",
  "Rajshahi Orchards",
  "Premium Harvests",
  "Imported Specials"
];

export default function UnifiedAdminDashboard() {
  // Authentication & Global states
  const [token, setToken] = useState(null);
  const [adminUsername, setAdminUsername] = useState('Admin');
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);

  // Active Menu Tabs
  const [activeMenu, setActiveMenu] = useState('Dashboard'); // Main sidebar menus
  const [activeSubMenu, setActiveSubMenu] = useState('All Products'); // Sub-menu state for Products
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [productsSubExpanded, setProductsSubExpanded] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Restore Active Menu from Session Storage on load
  useEffect(() => {
    const storedMenu = sessionStorage.getItem('adminActiveMenu');
    const storedSubMenu = sessionStorage.getItem('adminActiveSubMenu');
    if (storedMenu) setActiveMenu(storedMenu);
    if (storedSubMenu) setActiveSubMenu(storedSubMenu);
  }, []);

  // Sync Active Menu to Session Storage on change
  useEffect(() => {
    sessionStorage.setItem('adminActiveMenu', activeMenu);
    sessionStorage.setItem('adminActiveSubMenu', activeSubMenu);
  }, [activeMenu, activeSubMenu]);

  // Auto-close mobile drawer on menu switches
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [activeMenu, activeSubMenu]);

  useEffect(() => {
    if (activeMenu === 'Orders' && token) {
      fetch('/api/orders/admin/mark-seen', { method: 'PATCH', credentials: 'include' })
        .then(() => setUnseenOrders(0))
        .catch(() => {});
    }
  }, [activeMenu, token]);

  // Premium Dialog Modal state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTitle, setDialogTitle] = useState('Notification');
  const [dialogMessage, setDialogMessage] = useState('');
  const [dialogConfirmCallback, setDialogConfirmCallback] = useState(null);
  const [dialogType, setDialogType] = useState('info'); // 'success' | 'danger' | 'warning' | 'info'

  const showModalAlert = (message, title = 'Notification', type = 'info') => {
    setDialogTitle(title);
    setDialogMessage(message);
    setDialogConfirmCallback(null);
    setDialogType(type);
    setDialogOpen(true);
  };

  const showModalConfirm = (message, onConfirm, title = 'Confirmation Required', type = 'warning') => {
    setDialogTitle(title);
    setDialogMessage(message);
    setDialogConfirmCallback(() => onConfirm);
    setDialogType(type);
    setDialogOpen(true);
  };

  // Core Data Lists
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [abandonedCarts, setAbandonedCarts] = useState([]);
  const [customerTab, setCustomerTab] = useState('Successful');
  const [orderTab, setOrderTab] = useState('Successful'); // 'Successful' | 'Abandoned'
  const [tickets, setTickets] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);

  // Mock State Lists (kept in local memory for live interactive panel editing)
  const [categories, setCategories] = useState([]);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [unseenOrders, setUnseenOrders] = useState(0);
  const [reports, setReports] = useState(null);

  const [brands, setBrands] = useState([
    { id: '1', name: 'Amaira Fruits', logo: '🍒', banner: 'garden.jpg' },
    { id: '2', name: 'Rajshahi Orchards', logo: '🥭', banner: 'rajshahi.jpg' }
  ]);

  const [attributes, setAttributes] = useState([
    { id: '1', name: 'Weight', values: ['5 Kg', '10 Kg', '20 Kg'] },
    { id: '2', name: 'Jar Size', values: ['400g', '1 Kg'] }
  ]);

  const [coupons, setCoupons] = useState([]);

  const [flashSales, setFlashSales] = useState([
    { title: 'Summer Mango Festival', discount: 15, active: true, start: '2026-06-16', end: '2026-06-30' }
  ]);

  const [reviews] = useState([]);
  const [storeInfo, setStoreInfo] = useState(normalizeStoreInfo());
  const [blacklistedPhones, setBlacklistedPhones] = useState([]);
  const [blacklistInput, setBlacklistInput] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderDateFrom, setOrderDateFrom] = useState('');
  const [orderDateTo, setOrderDateTo] = useState('');
  const [abandonedClearDays, setAbandonedClearDays] = useState(30);

  const [blogs, setBlogs] = useState([
    { id: '1', title: 'Why Organic Mangoes are Safer for Children', category: 'Health Tips', views: 320, author: 'Dr. Tasnim Ahmed' },
    { id: '2', title: 'A Guide to Ripening Mangoes Naturally at Home', category: 'DIY Guides', views: 480, author: 'Sarker Zaman' }
  ]);



  const [shippingConfig, setShippingConfig] = useState({
    dhakaCharge: 80,
    subDhakaCharge: 110,
    outsideDhakaCharge: 150,
    freeDeliveryThreshold: 0,
    weightExtraPerKg: 0,
    courierName: 'Steadfast'
  });

  const [paymentConfig, setPaymentConfig] = useState({
    bkashEnabled: true,
    bkashMerchant: '01740414134',
    nagadEnabled: true,
    nagadMerchant: '01740414134',
    rocketEnabled: false,
    rocketMerchant: '',
    sslEnabled: true,
    stripeEnabled: false
  });

  // Action / Selected modal details
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showPackingSlip, setShowPackingSlip] = useState(false);
  const [selectedCustomerNotes, setSelectedCustomerNotes] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [replyTicketId, setReplyTicketId] = useState(null);
  const [replyTicketUserId, setReplyTicketUserId] = useState(null);

  // Form States (Add/Edit Product)
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    title: '',
    description: '',
    pricePerKg: '',
    daysLeftForPrice: '',
    category: CATEGORIES[0],
    slug: '',
    mainImage: '',
    galleryImages: [],
    variantsList: [],
    freeDelivery: false,
    inStock: true,
    isAvailable: true,
    stockQuantity: 0,
    sku: '',
    barcode: '',
    weight: '5 Kg',
    dimension: '12x12x10 Inch',
    brand: BRANDS[0],
    tags: 'mango, fresh, organic',
    seoTitle: '',
    seoMeta: ''
  });

  // Form States (Generic Add Forms)
  const [newCat, setNewCat] = useState({ name: '', name_bn: '', slug: '', emoji: '', image: '', sort_order: '', active: true });
  const [newBrand, setNewBrand] = useState({ name: '', logo: '', banner: '' });
  const [newAttr, setNewAttr] = useState({ name: '', values: '' });
  
  const [isEditingCoupon, setIsEditingCoupon] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [couponForm, setCouponForm] = useState({
    code: '', type: 'Percentage', amount: '', min_purchase: '', max_discount: '', expiry_date: '', usage_limit: '', active: true
  });
  const [newBlog, setNewBlog] = useState({ title: '', category: '', content: '', author: '' });

  // Security Staff & Roles list
  const [staff, setStaff] = useState([
    { name: 'Sarwar Jahan', email: 'owner@amairafruits.com', role: 'Super Admin', modules: 'All' },
    { name: 'Mamun Khan', email: 'mamun@amairafruits.com', role: 'Order Manager', modules: 'Orders, Shipping' }
  ]);
  const [newStaff, setNewStaff] = useState({ name: '', email: '', role: 'Manager', modules: [] });

  // Verify Admin HttpOnly Cookie on Mount
  useEffect(() => {
    const verifySession = async () => {
      try {
        const apiUrl = '';
        const res = await fetch(`${apiUrl}/api/admin/verify`, { credentials: 'include' });
        if (!res.ok) {
          setAuthError(true);
          setLoading(false);
          window.location.href = '/admin/login';
          return;
        }
        const data = await res.json();
        setToken('cookie-auth');
        setAdminUsername(data.username || localStorage.getItem('adminUsername') || 'Admin');
      } catch (err) {
        setAuthError(true);
        setLoading(false);
        window.location.href = '/admin/login';
      }
    };
    verifySession();
  }, []);

  // Fetch Database Lists when Token is ready
  useEffect(() => {
    if (!token) return;
    loadAllAdminData();
  }, [token]);

  const loadAllAdminData = async () => {
    setLoading(true);
    const apiUrl = '';

    try {
      const [
        prodRes,
        ordRes,
        custRes,
        abandonRes,
        tickRes,
        contactRes,
        couponRes,
        settingsRes,
        catRes,
        unseenRes,
        reportsRes
      ] = await Promise.all([
        fetch(`${apiUrl}/api/products/admin`, { credentials: 'include', cache: 'no-store' }),
        fetch(`${apiUrl}/api/orders`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/orders/admin/successful-customers`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/orders/admin/abandoned-carts`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/admin/tickets`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/contact`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/coupons`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/settings/admin`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/categories/admin`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/orders/admin/unseen-count`, { credentials: 'include' }),
        fetch(`${apiUrl}/api/orders/admin/reports`, { credentials: 'include' })
      ]);

      if (ordRes.status === 401 || custRes.status === 401 || tickRes.status === 401) {
        handleLogout();
        return;
      }

      if (prodRes.ok) setProducts(await prodRes.json());
      if (ordRes.ok) setOrders(await ordRes.json());
      if (custRes.ok) setCustomers(await custRes.json());
      if (abandonRes.ok) setAbandonedCarts(await abandonRes.json());
      if (tickRes.ok) setTickets(await tickRes.json());
      if (contactRes.ok) setContactMessages(await contactRes.json());
      if (couponRes.ok) setCoupons(await couponRes.json());
      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        if (sData.shipping) setShippingConfig(prev => ({ ...prev, ...sData.shipping }));
        if (sData.payment) setPaymentConfig(prev => ({ ...prev, ...sData.payment }));
        setStoreInfo(normalizeStoreInfo(sData.store));
        setBlacklistedPhones(Array.isArray(sData.blacklistedPhones) ? sData.blacklistedPhones : []);
      }
      if (catRes.ok) setCategories(await catRes.json());
      if (unseenRes.ok) {
        const unseenData = await unseenRes.json();
        setUnseenOrders(unseenData.count || 0);
      }
      if (reportsRes.ok) setReports(await reportsRes.json());
    } catch (error) {
      console.error('Failed to load control center data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const apiUrl = '';
      await fetch(`${apiUrl}/api/admin/logout`, { method: 'POST', credentials: 'include' });
    } catch (e) {}
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUsername');
    window.location.href = '/';
  };

  // Coupon CRUD
  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    const apiUrl = '';
    
    const payload = {
      code: couponForm.code,
      type: couponForm.type,
      amount: parseFloat(couponForm.amount),
      min_purchase: couponForm.min_purchase ? parseFloat(couponForm.min_purchase) : 0,
      max_discount: couponForm.max_discount ? parseFloat(couponForm.max_discount) : null,
      expiry_date: couponForm.expiry_date ? new Date(couponForm.expiry_date).toISOString() : null,
      usage_limit: couponForm.usage_limit ? parseInt(couponForm.usage_limit) : null,
      active: couponForm.active
    };

    try {
      const method = isEditingCoupon ? 'PUT' : 'POST';
      const url = isEditingCoupon ? `${apiUrl}/api/coupons/${editingCouponId}` : `${apiUrl}/api/coupons`;

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showModalAlert(isEditingCoupon ? 'Coupon updated!' : 'Coupon created!', 'Success', 'success');
        resetCouponForm();
        loadAllAdminData();
      } else {
        const errorData = await res.json();
        showModalAlert(errorData.message || 'Operation failed', 'Error', 'danger');
      }
    } catch (err) {
      showModalAlert('Error saving coupon', 'Error', 'danger');
    }
  };

  const deleteCoupon = (id) => {
    showModalConfirm('Are you sure you want to delete this coupon?', async () => {
      const apiUrl = '';
      try {
        const res = await fetch(`${apiUrl}/api/coupons/${id}`, {
          method: 'DELETE',
          credentials: 'include'
        });
        if (res.ok) {
          showModalAlert('Coupon deleted', 'Success', 'success');
          loadAllAdminData();
        }
      } catch (error) {
        showModalAlert('Error connecting to server', 'Error', 'danger');
      }
    }, 'Delete Confirmation', 'danger');
  };

  const startEditCoupon = (coupon) => {
    setIsEditingCoupon(true);
    setEditingCouponId(coupon._id);
    setCouponForm({
      code: coupon.code,
      type: coupon.type,
      amount: coupon.amount.toString(),
      min_purchase: coupon.min_purchase ? coupon.min_purchase.toString() : '',
      max_discount: coupon.max_discount ? coupon.max_discount.toString() : '',
      expiry_date: coupon.expiry_date ? new Date(coupon.expiry_date).toISOString().substring(0, 10) : '',
      usage_limit: coupon.usage_limit ? coupon.usage_limit.toString() : '',
      active: coupon.active
    });
  };

  const resetCouponForm = () => {
    setIsEditingCoupon(false);
    setEditingCouponId(null);
    setCouponForm({
      code: '', type: 'Percentage', amount: '', min_purchase: '', max_discount: '', expiry_date: '', usage_limit: '', active: true
    });
  };

  const toggleCouponStatus = async (coupon) => {
    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/coupons/${coupon._id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !coupon.active })
      });
      if (res.ok) {
        loadAllAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Product CRUD
  const handleProductSubmit = async (e) => {
    e.preventDefault();
    const apiUrl = '';
    
    // Process variantsList
    const parsedVariants = productForm.variantsList
      .filter(v => v.label.trim() !== '' && !isNaN(parseFloat(v.price)))
      .map(v => ({ label: v.label.trim(), price: parseFloat(v.price) }));

    const payload = {
      title: productForm.title,
      name: productForm.title,
      description: productForm.description,
      pricePerKg: parseFloat(productForm.pricePerKg),
      price_per_kg: parseFloat(productForm.pricePerKg),
      basePrice: parseFloat(productForm.pricePerKg),
      daysLeftForPrice: productForm.daysLeftForPrice !== '' ? parseInt(productForm.daysLeftForPrice, 10) : undefined,
      price_validity_days: productForm.daysLeftForPrice !== '' ? parseInt(productForm.daysLeftForPrice, 10) : undefined,
      category: productForm.category,
      slug: productForm.slug || undefined,
      images: productForm.mainImage ? [productForm.mainImage, ...productForm.galleryImages] : productForm.galleryImages,
      variants: parsedVariants,
      freeDelivery: productForm.freeDelivery,
      inStock: productForm.inStock,
      is_available: productForm.isAvailable,
      stockQuantity: Number(productForm.stockQuantity) || 0,
      stock_kg: Number(productForm.stockQuantity) || 0,
      sku: productForm.sku,
      weightKg: Number(productForm.weight) || 1,
      metaTitle: productForm.seoTitle,
      metaDescription: productForm.seoMeta
    };

    try {
      const method = isEditingProduct ? 'PUT' : 'POST';
      const url = isEditingProduct 
        ? `${apiUrl}/api/products/${editingProductId}`
        : `${apiUrl}/api/products`;

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showModalAlert(isEditingProduct ? 'Product updated successfully!' : 'Product created successfully!', 'Success', 'success');
        resetProductForm();
        loadAllAdminData();
        setActiveSubMenu('All Products');
      } else {
        const errorData = await res.json();
        showModalAlert(errorData.message || 'Operation failed', 'Error', 'danger');
      }
    } catch (err) {
      showModalAlert('Error updating fruit catalog', 'Error', 'danger');
    }
  };

  const deleteProduct = (id) => {
    showModalConfirm('Are you sure you want to delete this product?', async () => {
      const apiUrl = '';
      try {
        const res = await fetch(`${apiUrl}/api/products/${id}`, {
          method: 'DELETE',
          credentials: 'include'
        });
        if (res.ok) {
          showModalAlert('Product deleted successfully', 'Success', 'success');
          loadAllAdminData();
        } else {
          showModalAlert('Delete failed', 'Error', 'danger');
        }
      } catch (error) {
        showModalAlert('Error connecting to server', 'Error', 'danger');
      }
    }, 'Delete Confirmation', 'danger');
  };

  const startEditProduct = (prod) => {
    setIsEditingProduct(true);
    setEditingProductId(prod._id);
    
    // Map variants directly
    const vList = prod.variants ? prod.variants.map(v => ({ label: v.label, price: v.price.toString() })) : [];

    setProductForm({
      title: prod.title,
      description: prod.description || '',
      pricePerKg: prod.pricePerKg ? prod.pricePerKg.toString() : (prod.price_per_kg ? prod.price_per_kg.toString() : (prod.basePrice ? prod.basePrice.toString() : '')),
      daysLeftForPrice: prod.price_validity_days != null ? String(prod.price_validity_days) : '',
      category: prod.category,
      slug: prod.slug || '',
      mainImage: prod.images && prod.images.length > 0 ? prod.images[0] : '',
      galleryImages: prod.images && prod.images.length > 1 ? prod.images.slice(1) : [],
      variantsList: vList,
      freeDelivery: prod.freeDelivery || false,
      inStock: prod.inStock !== undefined ? prod.inStock : true,
      isAvailable: prod.is_available !== false,
      stockQuantity: prod.stock_kg != null ? prod.stock_kg : 0,
      sku: prod.sku || '',
      barcode: prod.barcode || '',
      weight: prod.weight_kg != null ? String(prod.weight_kg) : '1',
      dimension: '12x12x10 Inch',
      brand: BRANDS[0],
      tags: 'fresh, organic, fruit',
      seoTitle: prod.meta_title || '',
      seoMeta: prod.meta_description || ''
    });
    setActiveSubMenu('Add Product');
  };

  const resetProductForm = () => {
    setIsEditingProduct(false);
    setEditingProductId(null);
    setProductForm({
      title: '',
      description: '',
      pricePerKg: '',
      daysLeftForPrice: '',
      category: (categories[0] && categories[0].name) || CATEGORIES[0],
      slug: '',
      mainImage: '',
      galleryImages: [],
      variantsList: [],
      freeDelivery: false,
      inStock: true,
      isAvailable: true,
      stockQuantity: 0,
      sku: '',
      barcode: '',
      weight: '1',
      dimension: '12x12x10 Inch',
      brand: BRANDS[0],
      tags: 'mango, fresh, organic',
      seoTitle: '',
      seoMeta: ''
    });
  };

  const handleImageUpload = async (e, isMain) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploadedUrls = [];
    const apiUrl = '';
    let tokenExpired = false;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append('image', file);

      try {
        const res = await fetch(`${apiUrl}/api/upload`, {
          method: 'POST',
          credentials: 'include',
          body: formData
        });
        
        if (res.status === 401) {
          tokenExpired = true;
          break;
        }

        const data = await res.json();
        if (res.ok) {
          uploadedUrls.push(data.url);
        } else {
          console.error('Single image upload failed:', data.message);
        }
      } catch (err) {
        console.error('Error uploading file:', err);
      }
    }

    if (tokenExpired) {
      showModalAlert('Your admin session has expired. Redirecting to login page...', 'Session Expired', 'danger');
      setTimeout(() => {
        handleLogout();
      }, 2500);
      return;
    }

    if (uploadedUrls.length > 0) {
      setProductForm(prev => {
        if (isMain) {
          return { ...prev, mainImage: uploadedUrls[0] };
        } else {
          return { ...prev, galleryImages: [...prev.galleryImages, ...uploadedUrls] };
        }
      });
    } else {
      showModalAlert('Image upload failed. Please try logging out and logging back in, or check the server logs.', 'Upload Failed', 'danger');
    }
  };

  // Order Actions
  const handleOrderStatusUpdate = async (orderId, newStatus) => {
    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        showModalAlert(`Order state updated to ${newStatus}`, 'Status Updated', 'success');
        loadAllAdminData();
      } else {
        const data = await res.json();
        showModalAlert(data.message || 'Failed to update order status', 'Error', 'danger');
      }
    } catch (error) {
      showModalAlert('Server communication error', 'Error', 'danger');
    }
  };

  // Customer Actions
  const toggleCustomerBlockStatus = async (id, currentBlock) => {
    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/admin/customers/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBlocked: !currentBlock })
      });
      if (res.ok) {
        showModalAlert(`User account ${!currentBlock ? 'Blocked' : 'Unblocked'} successfully!`, 'Status Updated', 'success');
        loadAllAdminData();
      }
    } catch (error) {
      showModalAlert('Failed to update block state', 'Error', 'danger');
    }
  };

  const adjustCustomerWallet = async (id, currentPoints) => {
    const amt = prompt('Enter point adjustment value (positive to add, negative to subtract):', '50');
    if (!amt) return;
    const value = parseInt(amt);
    if (isNaN(value)) {
      showModalAlert('Invalid numeric input', 'Validation Error', 'warning');
      return;
    }

    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/admin/customers/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loyaltyPoints: currentPoints + value })
      });
      if (res.ok) {
        showModalAlert(`Wallet Points updated to ${currentPoints + value}`, 'Points Updated', 'success');
        loadAllAdminData();
      }
    } catch (error) {
      showModalAlert('Failed to update wallet points', 'Error', 'danger');
    }
  };

  const saveCustomerAdminNote = async () => {
    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/admin/customers/${selectedCustomerId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: selectedCustomerNotes })
      });
      if (res.ok) {
        showModalAlert('Customer administrative notes saved!', 'Notes Saved', 'success');
        setSelectedCustomerId(null);
        loadAllAdminData();
      }
    } catch (error) {
      showModalAlert('Failed to save user note', 'Error', 'danger');
    }
  };

  // Support Ticket Actions
  const handleSupportTicketReplySubmit = async (e) => {
    e.preventDefault();
    if (!ticketReplyText.trim()) return;

    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/admin/tickets/${replyTicketUserId}/${replyTicketId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Resolved', reply: ticketReplyText })
      });
      if (res.ok) {
        showModalAlert('Reply submitted. Notification sent to customer!', 'Reply Sent', 'success');
        setReplyTicketId(null);
        setTicketReplyText('');
        loadAllAdminData();
      }
    } catch (error) {
      showModalAlert('Failed to send reply', 'Error', 'danger');
    }
  };

  const updateContactMessageStatus = async (msgId, newStatus) => {
    const apiUrl = '';
    try {
      const res = await fetch(`${apiUrl}/api/contact/${msgId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setContactMessages(prev => prev.map(m => m._id === msgId ? { ...m, status: newStatus } : m));
        showModalAlert('Contact message status updated!', 'Status Changed', 'success');
      } else {
        showModalAlert('Failed to update contact message status.', 'Error', 'error');
      }
    } catch (err) {
      showModalAlert('Network error occurred.', 'Error', 'error');
    }
  };

  if (authError) {
    return (
      <div style={{ minHeight: '85vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#e62c2c', gap: '1rem' }}>
        <h2>🔒 Administrative Authentication Required</h2>
        <p>Please log in with admin privileges.</p>
        <Link href="/admin/login" className="btn btn-primary">Login Panel</Link>
      </div>
    );
  }

  // Dashboard Stats Calculations
  const totalOrdersCount = orders.length;
  const pendingOrdersCount = orders.filter(o => o.order_status?.toLowerCase() === 'pending').length;
  const confirmedOrdersCount = orders.filter(o => o.order_status?.toLowerCase() === 'confirmed').length;
  const shippedOrdersCount = orders.filter(o => o.order_status?.toLowerCase() === 'shipped').length;
  const deliveredOrdersCount = orders.filter(o => o.order_status?.toLowerCase() === 'delivered').length;
  const cancelledOrdersCount = orders.filter(o => o.order_status?.toLowerCase() === 'cancelled').length;

  const totalRevenue = orders
    .filter(o => o.order_status?.toLowerCase() === 'delivered')
    .reduce((acc, curr) => acc + (parseFloat(curr.total) || 0), 0);

  const lowStockCount = products.filter(p => !p.inStock || (Number(p.stock_kg) > 0 && Number(p.stock_kg) <= 5)).length;

  // Real Top Selling Products calculated from actual orders
  const productSalesMap = {};
  orders.forEach(o => {
    if (o.order_status?.toLowerCase() === 'cancelled') return;
    (o.items || []).forEach(item => {
      const name = item.product_name || item.productTitle || 'Unknown Product';
      const qty = Number(item.quantity_kg || item.quantity) || 1;
      const rev = Number(item.subtotal) || (qty * (Number(item.price_per_kg || item.price) || 0));
      if (!productSalesMap[name]) {
        productSalesMap[name] = { title: name, unitsSold: 0, revenue: 0 };
      }
      productSalesMap[name].unitsSold += qty;
      productSalesMap[name].revenue += rev;
    });
  });
  const topSellingProducts = Object.values(productSalesMap)
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 5);
  
  // Calculate real daily sales trend and order counts for the last 7 days exactly
  const salesGraphData = [];
  const today = new Date();
  today.setHours(0,0,0,0);
  
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dayName = dayNames[d.getDay()];
    
    let dailySales = 0;
    let dailyCount = 0;
    
    orders.forEach(o => {
      if (o.order_status?.toLowerCase() === 'delivered') {
        const dateString = o.created_at || o.createdAt;
        if (dateString) {
          const od = new Date(dateString);
          if (od.getDate() === d.getDate() && od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear()) {
            dailySales += (parseFloat(o.total) || 0);
            dailyCount += 1;
          }
        }
      }
    });
    
    salesGraphData.push({ day: dayName, sales: dailySales, count: dailyCount });
  }

  const maxGraphVal = Math.max(...salesGraphData.map(d => d.sales));

  return (
    <section className="admin-dashboard-container">
      
      {/* Backdrop for Mobile Sidebar Drawer */}
      <div className={`admin-backdrop ${mobileSidebarOpen ? 'open' : ''}`} onClick={() => setMobileSidebarOpen(false)}></div>
      
      {/* LEFT SIDEBAR NAVIGATION */}
      <aside className={`admin-sidebar-nav ${sidebarExpanded ? '' : 'collapsed'} ${mobileSidebarOpen ? 'open' : ''}`}>
        {/* Brand Banner Header */}
        <div style={{ 
          padding: '1.25rem', 
          borderBottom: '1px solid rgba(255,255,255,0.1)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: sidebarExpanded ? 'space-between' : 'center'
        }}>
          {sidebarExpanded && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img src="/logo.png" alt="Amaira Fruits" style={{ height: '30px', width: 'auto' }} />
                <span style={{ fontSize: '1.25rem', fontWeight: '800' }}>Admin</span>
              </div>
              <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>Control Console</div>
              <a href="/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '0.5rem', fontSize: '0.75rem', color: '#60a5fa', textDecoration: 'none', border: '1px solid #60a5fa', padding: '0.15rem 0.4rem', borderRadius: '0.25rem' }}>
                🛒 View Storefront
              </a>
            </div>
          )}
          <button 
            onClick={() => setSidebarExpanded(!sidebarExpanded)} 
            style={{ background: 'none', border: 'none', color: '#ffffff', fontSize: '1.2rem', cursor: 'pointer' }}
          >
            {sidebarExpanded ? '◀' : '▶'}
          </button>
        </div>

        {/* Sidebar Nav Items */}
        <nav style={{ padding: '1rem 0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: 1 }}>
          
          {/* Main Dashboard item */}
          <button 
            className={`admin-tab-btn ${activeMenu === 'Dashboard' ? 'active' : ''}`}
            onClick={() => setActiveMenu('Dashboard')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', width: '100%', 
              padding: '0.75rem 1rem', background: activeMenu === 'Dashboard' ? 'rgba(255,255,255,0.15)' : 'none',
              border: 'none', color: '#ffffff', textAlign: 'left', borderRadius: '0.5rem', cursor: 'pointer',
              fontWeight: activeMenu === 'Dashboard' ? '700' : 'normal'
            }}
          >
            <span>📊</span>
            {sidebarExpanded && <span>Dashboard</span>}
          </button>

          {/* Products parent tab */}
          <div>
            <button 
              onClick={() => {
                setActiveMenu('Products');
                setProductsSubExpanded(!productsSubExpanded);
              }}
              style={{ 
                display: 'flex', alignItems: 'center', gap: '1rem', width: '100%', 
                padding: '0.75rem 1rem', background: activeMenu === 'Products' ? 'rgba(255,255,255,0.15)' : 'none',
                border: 'none', color: '#ffffff', textAlign: 'left', borderRadius: '0.5rem', cursor: 'pointer',
                fontWeight: activeMenu === 'Products' ? '700' : 'normal', justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span>📦</span>
                {sidebarExpanded && <span>Products</span>}
              </div>
              {sidebarExpanded && (<span>{productsSubExpanded ? '▼' : '▶'}</span>)}
            </button>

            {/* Submenus under Products */}
            {productsSubExpanded && sidebarExpanded && (
              <div style={{ paddingLeft: '1.75rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {[
                  { label: 'All Products', icon: '📝' },
                  { label: 'Add Product', icon: '➕' },
                  { label: 'Categories', icon: '🗂️' }
                ].map(sub => (
                  <button
                    key={sub.label}
                    onClick={() => {
                      setActiveMenu('Products');
                      setActiveSubMenu(sub.label);
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%',
                      padding: '0.5rem 0.75rem', background: activeSubMenu === sub.label && activeMenu === 'Products' ? 'rgba(255,255,255,0.25)' : 'none',
                      border: 'none', color: '#ffffff', textAlign: 'left', borderRadius: '0.35rem', cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    <span>{sub.icon}</span>
                    <span>{sub.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Simple Tab list mapping (incomplete mockup sections hidden until backend APIs exist) */}
          {[
            { id: 'Orders', icon: '🛒', label: unseenOrders > 0 ? `Orders (${unseenOrders})` : 'Orders' },
            { id: 'Customers', icon: '👥', label: 'Customers' },
            { id: 'Reviews', icon: '⭐', label: 'Reviews' },
            { id: 'Coupons', icon: '🎟️', label: 'Coupons' },
            { id: 'Shipping', icon: '🚚', label: 'Shipping' },
            { id: 'Payments', icon: '💳', label: 'Payments' },
            { id: 'Reports', icon: '📈', label: 'Reports' },
            { id: 'Support', icon: '💬', label: 'Support' },
            { id: 'Settings', icon: '⚙️', label: 'Settings' }
          ].map(menu => (
            <button
              key={menu.id}
              className={`admin-tab-btn ${activeMenu === menu.id ? 'active' : ''}`}
              onClick={() => setActiveMenu(menu.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '1rem', width: '100%',
                padding: '0.75rem 1rem', background: activeMenu === menu.id ? 'rgba(255,255,255,0.15)' : 'none',
                border: 'none', color: '#ffffff', textAlign: 'left', borderRadius: '0.5rem', cursor: 'pointer',
                fontWeight: activeMenu === menu.id ? '700' : 'normal'
              }}
            >
              <span>{menu.icon}</span>
              {sidebarExpanded && <span>{menu.label}</span>}
            </button>
          ))}

          {/* Logout button */}
          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: '1rem', width: '100%',
              padding: '0.75rem 1rem', background: 'none', border: 'none',
              color: '#ffa4a4', textAlign: 'left', borderRadius: '0.5rem', cursor: 'pointer',
              marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem'
            }}
          >
            <span>🚪</span>
            {sidebarExpanded && <span>Logout</span>}
          </button>
        </nav>

        {/* Sidebar Footer */}
        {sidebarExpanded && (
          <div style={{ padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.8rem', opacity: 0.8, textAlign: 'center' }}>
            User: <strong>{adminUsername}</strong>
          </div>
        )}
      </aside>

      {/* RIGHT CONTENT AREA */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        
        {/* Sticky Mobile Header */}
        <header className="admin-mobile-header">
          <Link href="/" className="logo-link" style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src="/logo.png" alt="Amaira Fruits" style={{ height: '36px', width: 'auto' }} />
          </Link>
          <button 
            className="admin-mobile-menu-btn" 
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            aria-label="Toggle Menu"
          >
            ☰
          </button>
        </header>

        <main className="admin-main-content">
        
        {/* Global Loading Spinner */}
        {loading ? (
          <div style={{ display: 'flex', height: '80vh', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontWeight: 'bold' }}>
            🔄 Loading Amaira Control Center Modules...
          </div>
        ) : (
          <div className="animate-slide-up">
            
            {/* Header info bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h1 style={{ fontSize: '2rem', color: 'var(--primary)', fontWeight: '800', margin: 0 }}>
                  {activeMenu} {activeMenu === 'Products' ? `> ${activeSubMenu}` : ''}
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                  Manage store parameters, products catalog, security roles, and logs.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <span className="ticket-badge resolved" style={{ fontSize: '0.85rem' }}>Cloud DB Sync: Connected</span>
                <button onClick={loadAllAdminData} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                  🔄 Refresh Data
                </button>
              </div>
            </div>

            {/* MODULE PANEL ROUTER CONTAINER */}
            <div className="card" style={{ padding: '2.5rem', borderRadius: '1rem', backgroundColor: '#ffffff', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              
              {/* =============================================================== */}
              {/* 1. DASHBOARD MODULE OVERVIEW */}
              {/* =============================================================== */}
              {activeMenu === 'Dashboard' && (
                <div>
                  {/* Grid Widgets */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
                    
                    <div style={{ padding: '1.25rem', borderRadius: '0.75rem', backgroundColor: '#e8f5e9', border: '1px solid #c8e6c9' }}>
                      <span style={{ fontSize: '1.75rem' }}>৳</span>
                      <h4 style={{ color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 'bold', margin: '0.5rem 0' }}>TODAY SALES / REVENUE</h4>
                      <h2 style={{ fontSize: '1.85rem', color: 'var(--primary)', fontWeight: '800', margin: 0 }}>৳ {totalRevenue}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>From delivered checkouts</span>
                    </div>

                    <div style={{ padding: '1.25rem', borderRadius: '0.75rem', backgroundColor: '#efebe9', border: '1px solid #d7ccc8' }}>
                      <span style={{ fontSize: '1.75rem' }}>📦</span>
                      <h4 style={{ color: '#5d4037', fontSize: '0.8rem', fontWeight: 'bold', margin: '0.5rem 0' }}>TOTAL PRODUCTS</h4>
                      <h2 style={{ fontSize: '1.85rem', color: '#5d4037', fontWeight: '800', margin: 0 }}>{products.length}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Live in catalog</span>
                    </div>

                    <div style={{ padding: '1.25rem', borderRadius: '0.75rem', backgroundColor: '#fff3e0', border: '1px solid #ffe0b2' }}>
                      <span style={{ fontSize: '1.75rem' }}>⏳</span>
                      <h4 style={{ color: '#e65100', fontSize: '0.8rem', fontWeight: 'bold', margin: '0.5rem 0' }}>PENDING ORDERS</h4>
                      <h2 style={{ fontSize: '1.85rem', color: '#e65100', fontWeight: '800', margin: 0 }}>{pendingOrdersCount}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Awaiting verification</span>
                    </div>

                    <div style={{ padding: '1.25rem', borderRadius: '0.75rem', backgroundColor: '#ffebee', border: '1px solid #ffcdd2' }}>
                      <span style={{ fontSize: '1.75rem' }}>🚨</span>
                      <h4 style={{ color: '#c62828', fontSize: '0.8rem', fontWeight: 'bold', margin: '0.5rem 0' }}>LOW STOCK ALERT</h4>
                      <h2 style={{ fontSize: '1.85rem', color: '#c62828', fontWeight: '800', margin: 0 }}>{lowStockCount}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Out of stock / critical</span>
                    </div>

                  </div>

                  {/* Graph & Stats row */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem', marginBottom: '2.5rem' }}>
                    
                    {/* SVG GRAPH CHART */}
                    <div>
                      <h3 style={{ fontSize: '1.15rem', marginBottom: '1.25rem' }}>📈 Weekly Revenue Trends (৳)</h3>
                      <div style={{ 
                        height: '240px', 
                        border: '1px solid var(--border-color)', 
                        borderRadius: '0.75rem', 
                        padding: '1.5rem',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'space-between',
                        backgroundColor: '#fafafa',
                        position: 'relative'
                      }}>
                        {salesGraphData.map((d, index) => {
                          const percent = maxGraphVal > 0 ? (d.sales / maxGraphVal) * 80 : 50;
                          return (
                            <div key={index} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                              <div style={{ fontSize: '0.7rem', fontWeight: 'bold', marginBottom: '0.25rem', color: 'var(--primary)', textAlign: 'center', lineHeight: '1.2' }}>
                                ৳{d.sales}
                                <br/>
                                <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>({d.count} {d.count === 1 ? 'order' : 'orders'})</span>
                              </div>
                              <div style={{
                                width: '28px',
                                height: `${percent}%`,
                                backgroundColor: 'var(--primary)',
                                borderRadius: '0.25rem 0.25rem 0 0',
                                transition: 'height 0.5s ease-out'
                              }}></div>
                              <span style={{ fontSize: '0.75rem', fontWeight: 'bold', marginTop: '0.5rem', color: 'var(--text-muted)' }}>{d.day}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Stock overview status & Top sellers */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      
                      <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>🏆</span> Top Selling Products
                        </h4>
                        <ul style={{ paddingLeft: '1rem', marginTop: '0.75rem', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          {topSellingProducts.length > 0 ? topSellingProducts.map((p, idx) => (
                            <li key={idx}>
                              <strong>{p.title}</strong> — {p.unitsSold} sold (৳{p.revenue.toLocaleString()})
                            </li>
                          )) : (
                            <li style={{ color: 'var(--text-muted)' }}>No sales recorded yet.</li>
                          )}
                        </ul>
                      </div>

                      <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', color: '#c62828', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>⚠️</span> Low Stock Listings
                        </h4>
                        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {products.filter(p => !p.inStock).length > 0 ? (
                            products.filter(p => !p.inStock).map(p => (
                              <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px solid #eee' }}>
                                <span>{p.title}</span>
                                <span style={{ color: '#c62828', fontWeight: 'bold' }}>OUT OF STOCK</span>
                              </div>
                            ))
                          ) : (
                            <p style={{ margin: 0 }}>All products listed are currently marked In Stock.</p>
                          )}
                        </div>
                      </div>

                    </div>

                  </div>

                  {/* Recent orders short table */}
                  <div>
                    <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>🛒 Recent Orders (Last 5)</h3>
                    <div className="admin-table-container">
                      <table className="admin-table" style={{ fontSize: '0.85rem' }}>
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Item Details</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.slice(0, 5).map(o => (
                            <tr key={o._id}>
                              <td><strong>{o.order_number}</strong></td>
                              <td>{o.customer_snapshot?.name} ({o.customer_snapshot?.phone})</td>
                              <td>{o.items?.map(i => `${i.product_name || i.productTitle || 'Item'} (${i.variant_name || i.variant || 'Default'}) x${i.quantity_kg || i.quantity || 1}`).join(', ')}</td>
                              <td>৳{o.total}</td>
                              <td>
                                <span className={`ticket-badge ${o.order_status === 'delivered' ? 'resolved' : 'open'}`}>
                                  {orderStatusLabel(o.order_status)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              )}

              {/* =============================================================== */}
              {/* 2. PRODUCTS -> ALL PRODUCTS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Products' && activeSubMenu === 'All Products' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <h3>Product Catalog Matrix ({products.length} Products)</h3>
                    <button onClick={() => { setActiveSubMenu('Add Product'); resetProductForm(); }} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      ➕ Add Product
                    </button>
                  </div>

                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Image</th>
                          <th>Title</th>
                          <th>Category</th>
                          <th>Price / Kg</th>
                          <th>Stock</th>
                          <th>Storefront</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map(prod => {
                          const img = prod.images && prod.images.length > 0 ? prod.images[0] : "https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=80";
                          const categoryRecord = categories.find((cat) => cat.name === prod.category);
                          const categoryInactive = categoryRecord?.active === false;
                          const storefrontVisible = prod.is_available !== false && !categoryInactive;
                          return (
                            <tr key={prod._id}>
                              <td>
                                <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', maxWidth: '100px' }}>
                                  {prod.images && prod.images.length > 0 ? (
                                    prod.images.slice(0, 3).map((image, idx) => (
                                      <img key={idx} src={image} alt={`product-${idx}`} style={{ width: '30px', height: '30px', objectFit: 'cover', borderRadius: '0.25rem' }} />
                                    ))
                                  ) : (
                                    <img src="https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=80" alt="placeholder" style={{ width: '30px', height: '30px', objectFit: 'cover', borderRadius: '0.25rem' }} />
                                  )}
                                  {prod.images && prod.images.length > 3 && (
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>+{prod.images.length - 3}</span>
                                  )}
                                </div>
                              </td>
                              <td>
                                <strong style={{ color: 'var(--primary)' }}>{prod.title}</strong>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Slug: {prod.slug}</div>
                              </td>
                              <td>{prod.category}</td>
                              <td><strong>৳ {prod.price_per_kg || prod.pricePerKg || prod.basePrice}</strong></td>
                              <td>
                                <span className={`ticket-badge ${prod.inStock ? 'resolved' : 'open'}`} style={{ backgroundColor: prod.inStock ? undefined : '#f8d7da', color: prod.inStock ? undefined : '#721c24' }}>
                                  {prod.inStock ? 'In Stock' : 'Out of Stock'}
                                </span>
                              </td>
                              <td>
                                <span className={`ticket-badge ${storefrontVisible ? 'resolved' : 'open'}`} style={{ backgroundColor: storefrontVisible ? undefined : '#f8d7da', color: storefrontVisible ? undefined : '#721c24' }}>
                                  {storefrontVisible ? 'Visible' : 'Hidden'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <button onClick={() => startEditProduct(prod)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                                    Edit
                                  </button>
                                  <button
                                    disabled={categoryInactive}
                                    title={categoryInactive ? 'Reactivate the category to show this product on the storefront' : undefined}
                                    onClick={async () => {
                                      if (categoryInactive) return;
                                      const res = await fetch(`/api/products/${prod._id}`, {
                                        method: 'PUT',
                                        credentials: 'include',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ is_available: prod.is_available === false })
                                      });
                                      if (!res.ok) {
                                        const data = await res.json().catch(() => ({}));
                                        showModalAlert(data.message || 'Could not update storefront visibility', 'Error', 'danger');
                                        return;
                                      }
                                      loadAllAdminData();
                                    }}
                                    className="btn btn-outline"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', opacity: categoryInactive ? 0.55 : 1 }}
                                  >
                                    {categoryInactive ? 'Hidden' : (prod.is_available === false ? 'Show' : 'Hide')}
                                  </button>
                                  <button onClick={() => deleteProduct(prod._id)} className="btn btn-accent" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', backgroundColor: '#e62c2c' }}>
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 3. PRODUCTS -> ADD PRODUCT FORM */}
              {/* =============================================================== */}
              {activeMenu === 'Products' && activeSubMenu === 'Add Product' && (
                <div style={{ maxWidth: '800px' }}>
                  <h3>{isEditingProduct ? '📝 Edit Product Listing' : '➕ Create New Product'}</h3>
                  <form onSubmit={handleProductSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
                    
                    <div className="form-group">
                      <label className="form-label">Product Title *</label>
                      <input 
                        type="text" className="form-input" required
                        value={productForm.title} onChange={e => setProductForm({ ...productForm, title: e.target.value })}
                        placeholder="e.g. Premium Rajshahi Langra Mango"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">URL Slug</label>
                      <input
                        type="text" className="form-input"
                        value={productForm.slug}
                        onChange={e => setProductForm({ ...productForm, slug: e.target.value })}
                        placeholder="kept unchanged unless you edit it"
                      />
                      <small style={{ color: 'var(--text-muted)' }}>Leave blank on create to generate from the title. Editing the title will not change an existing product URL.</small>
                    </div>

                    <div className="admin-grid-2">
                      <div className="form-group">
                        <label className="form-label">Category *</label>
                        <select className="form-input" value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })}>
                          {(categories.length > 0 ? categories : CATEGORIES.map(name => ({ name, active: true }))).map(cat => (
                            <option key={cat._id || cat.name} value={cat.name}>
                              {cat.name}{cat.active === false ? ' (inactive)' : ''}
                            </option>
                          ))}
                          {productForm.category && !(categories.length > 0 ? categories : CATEGORIES.map(name => ({ name }))).some(cat => cat.name === productForm.category) && (
                            <option value={productForm.category}>{productForm.category}</option>
                          )}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Product Brand</label>
                        <select className="form-input" value={productForm.brand} onChange={e => setProductForm({ ...productForm, brand: e.target.value })}>
                          {BRANDS.map(br => <option key={br} value={br}>{br}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="admin-grid-2">
                      <div className="form-group">
                        <label className="form-label">SKU Code (Stock Keeping Unit)</label>
                        <input type="text" className="form-input" value={productForm.sku} onChange={e => setProductForm({ ...productForm, sku: e.target.value })} placeholder="e.g. AM-LNGR-01" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Barcode Number (EAN)</label>
                        <input type="text" className="form-input" value={productForm.barcode} onChange={e => setProductForm({ ...productForm, barcode: e.target.value })} placeholder="e.g. 740414134012" />
                      </div>
                    </div>

                    <div className="admin-grid-2">
                      <div className="form-group">
                        <label className="form-label">Price per Kg (৳) *</label>
                        <input type="number" className="form-input" required value={productForm.pricePerKg} onChange={e => setProductForm({ ...productForm, pricePerKg: e.target.value })} placeholder="150" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Price validity (days)</label>
                        <input type="number" className="form-input" value={productForm.daysLeftForPrice} onChange={e => setProductForm({ ...productForm, daysLeftForPrice: e.target.value })} placeholder="e.g. 5" />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', padding: '0.5rem 0' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="checkbox" checked={productForm.freeDelivery} onChange={e => setProductForm({ ...productForm, freeDelivery: e.target.checked })} />
                        <strong>Free Delivery Option</strong>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="checkbox" checked={productForm.inStock} onChange={e => setProductForm({ ...productForm, inStock: e.target.checked })} />
                        <strong>Listed in Stock</strong>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="checkbox" checked={productForm.isAvailable} onChange={e => setProductForm({ ...productForm, isAvailable: e.target.checked })} />
                        <strong>Visible on storefront</strong>
                      </label>
                    </div>

                    <div className="form-group">
                      <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Package Variants</span>
                        <button 
                          type="button" 
                          onClick={() => setProductForm({ ...productForm, variantsList: [...productForm.variantsList, { label: '', price: '' }] })}
                          className="btn btn-outline" 
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                        >
                          ➕ Add Variant
                        </button>
                      </label>
                      {productForm.variantsList.length === 0 ? (
                        <div style={{ padding: '1rem', border: '1px dashed var(--border-color)', borderRadius: '0.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          No variants added. Base price will be used.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {productForm.variantsList.map((variant, index) => (
                            <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                              <input 
                                type="text" className="form-input" placeholder="e.g. 5 Kg Package" style={{ flex: 2 }}
                                value={variant.label} 
                                onChange={(e) => {
                                  const newList = [...productForm.variantsList];
                                  newList[index].label = e.target.value;
                                  setProductForm({ ...productForm, variantsList: newList });
                                }}
                              />
                              <input 
                                type="number" className="form-input" placeholder="Price (৳)" style={{ flex: 1 }}
                                value={variant.price} 
                                onChange={(e) => {
                                  const newList = [...productForm.variantsList];
                                  newList[index].price = e.target.value;
                                  setProductForm({ ...productForm, variantsList: newList });
                                }}
                              />
                              <button 
                                type="button" 
                                onClick={() => {
                                  const newList = productForm.variantsList.filter((_, i) => i !== index);
                                  setProductForm({ ...productForm, variantsList: newList });
                                }}
                                style={{ background: 'none', border: 'none', color: '#e62c2c', cursor: 'pointer', fontSize: '1.2rem', padding: '0 0.25rem' }}
                                title="Remove Variant"
                              >
                                ✖
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="admin-grid-2">
                      <div className="form-group">
                        <label className="form-label">Stock quantity (kg / packs)</label>
                        <input type="number" className="form-input" value={productForm.stockQuantity} onChange={e => setProductForm({ ...productForm, stockQuantity: e.target.value })} placeholder="0" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Weight (Kg)</label>
                        <input type="text" className="form-input" value={productForm.weight} onChange={e => setProductForm({ ...productForm, weight: e.target.value })} placeholder="1" />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Box Dimensions (Inch)</label>
                      <input type="text" className="form-input" value={productForm.dimension} onChange={e => setProductForm({ ...productForm, dimension: e.target.value })} placeholder="12x12x10 Inch" />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea className="form-input" rows="4" value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} placeholder="Detailed harvesting details..." />
                    </div>

                    <div className="form-group">
                      <label className="form-label">SEO Meta Title</label>
                      <input type="text" className="form-input" value={productForm.seoTitle} onChange={e => setProductForm({ ...productForm, seoTitle: e.target.value })} placeholder="SEO optimization tag" />
                    </div>

                    <div className="form-group">
                      <label className="form-label">SEO Meta Description</label>
                      <textarea className="form-input" rows="2" value={productForm.seoMeta} onChange={e => setProductForm({ ...productForm, seoMeta: e.target.value })} placeholder="SEO page summary..." />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Upload Main Product Image</label>
                      <input type="file" className="form-input" accept="image/*" onChange={(e) => handleImageUpload(e, true)} />
                      {productForm.mainImage && (
                        <div style={{ position: 'relative', width: '100px', height: '100px', marginTop: '1rem', borderRadius: '0.25rem', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                          <img src={productForm.mainImage} alt="main preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button 
                            type="button" onClick={() => setProductForm(prev => ({ ...prev, mainImage: '' }))}
                            style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(255,0,0,0.8)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.75rem', width: '20px', height: '20px' }}
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Upload Gallery Images (Optional)</label>
                      <input type="file" className="form-input" accept="image/*" multiple onChange={(e) => handleImageUpload(e, false)} />
                      {productForm.galleryImages.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                          {productForm.galleryImages.map((img, i) => (
                            <div key={i} style={{ position: 'relative', width: '70px', height: '70px', borderRadius: '0.25rem', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                              <img src={img} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              <button 
                                type="button" onClick={() => setProductForm(prev => ({ ...prev, galleryImages: prev.galleryImages.filter((_, idx) => idx !== i) }))}
                                style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(255,0,0,0.8)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.75rem', width: '20px', height: '20px' }}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>



                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                      <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 2rem' }}>
                        {isEditingProduct ? 'Save Product Changes' : 'Publish Product'}
                      </button>
                      <button type="button" onClick={() => { resetProductForm(); setActiveSubMenu('All Products'); }} className="btn btn-outline" style={{ padding: '0.75rem 2rem' }}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeMenu === 'Products' && activeSubMenu === 'Categories' && (
                <div className="admin-categories-layout">
                  <div>
                    <h3>{editingCategoryId ? 'Edit Category' : 'Add Category'}</h3>
                    <form onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newCat.name) return;
                      try {
                        const url = editingCategoryId ? `/api/categories/${editingCategoryId}` : '/api/categories';
                        const res = await fetch(url, {
                          method: editingCategoryId ? 'PUT' : 'POST',
                          credentials: 'include',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            name: newCat.name,
                            name_bn: newCat.name_bn,
                            slug: newCat.slug || undefined,
                            emoji: newCat.emoji,
                            image: newCat.image,
                            sort_order: newCat.sort_order === '' ? undefined : Number(newCat.sort_order),
                            active: newCat.active
                          })
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.message || 'Could not save category');
                        setNewCat({ name: '', name_bn: '', slug: '', emoji: '', image: '', sort_order: '', active: true });
                        setEditingCategoryId(null);
                        showModalAlert(editingCategoryId ? 'Category updated' : 'Category created', 'Success', 'success');
                        loadAllAdminData();
                      } catch (err) {
                        showModalAlert(err.message, 'Error', 'danger');
                      }
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                      <div className="form-group">
                        <label className="form-label">Category Name (English / stored value)</label>
                        <input type="text" className="form-input" required value={newCat.name} onChange={e => setNewCat({ ...newCat, name: e.target.value })} placeholder="e.g. Dried Mango (শুকনো আম)" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Bangla Name</label>
                        <input type="text" className="form-input" value={newCat.name_bn} onChange={e => setNewCat({ ...newCat, name_bn: e.target.value })} placeholder="e.g. শুকনো আম" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Slug</label>
                        <input type="text" className="form-input" value={newCat.slug} onChange={e => setNewCat({ ...newCat, slug: e.target.value })} placeholder="dried-mango" />
                      </div>
                      <div className="admin-grid-2">
                        <div className="form-group">
                          <label className="form-label">Emoji</label>
                          <input type="text" className="form-input" value={newCat.emoji} onChange={e => setNewCat({ ...newCat, emoji: e.target.value })} placeholder="🥭" />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Sort Order</label>
                          <input type="number" className="form-input" value={newCat.sort_order} onChange={e => setNewCat({ ...newCat, sort_order: e.target.value })} placeholder="10" />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Image URL (optional)</label>
                        <input type="text" className="form-input" value={newCat.image} onChange={e => setNewCat({ ...newCat, image: e.target.value })} placeholder="https://..." />
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input type="checkbox" checked={newCat.active} onChange={e => setNewCat({ ...newCat, active: e.target.checked })} />
                        Active on storefront
                      </label>
                      <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button type="submit" className="btn btn-primary">{editingCategoryId ? 'Update Category' : 'Save Category'}</button>
                        {editingCategoryId && (
                          <button type="button" className="btn btn-outline" onClick={() => { setEditingCategoryId(null); setNewCat({ name: '', name_bn: '', slug: '', emoji: '', image: '', sort_order: '', active: true }); }}>Cancel</button>
                        )}
                      </div>
                    </form>
                  </div>

                  <div>
                    <h3>Store Categories</h3>
                    <div className="admin-table-container" style={{ marginTop: '1.25rem', overflowX: 'auto' }}>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Order</th>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Products</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {categories.map((cat, index) => (
                            <tr key={cat._id || cat.id}>
                              <td>
                                <button className="btn btn-outline" style={{ padding: '0.2rem 0.45rem', marginRight: '0.25rem' }} disabled={index === 0} onClick={async () => {
                                  const next = [...categories];
                                  [next[index - 1], next[index]] = [next[index], next[index - 1]];
                                  await fetch('/api/categories/reorder', { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: next.map((c, i) => ({ id: c._id, sort_order: (i + 1) * 10 })) }) });
                                  loadAllAdminData();
                                }}>↑</button>
                                <button className="btn btn-outline" style={{ padding: '0.2rem 0.45rem' }} disabled={index === categories.length - 1} onClick={async () => {
                                  const next = [...categories];
                                  [next[index + 1], next[index]] = [next[index], next[index + 1]];
                                  await fetch('/api/categories/reorder', { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: next.map((c, i) => ({ id: c._id, sort_order: (i + 1) * 10 })) }) });
                                  loadAllAdminData();
                                }}>↓</button>
                              </td>
                              <td><strong>{cat.emoji ? `${cat.emoji} ` : ''}{cat.name}</strong><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{cat.name_bn}</div></td>
                              <td>{cat.slug}</td>
                              <td>{cat.productCount || 0}</td>
                              <td>{cat.active === false ? 'Inactive' : 'Active'}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => {
                                    setEditingCategoryId(cat._id);
                                    setNewCat({ name: cat.name || '', name_bn: cat.name_bn || '', slug: cat.slug || '', emoji: cat.emoji || '', image: cat.image || '', sort_order: cat.sort_order ?? '', active: cat.active !== false });
                                  }}>Edit</button>
                                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={async () => {
                                    await fetch(`/api/categories/${cat._id}/active`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: cat.active === false }) });
                                    loadAllAdminData();
                                  }}>{cat.active === false ? 'Activate' : 'Deactivate'}</button>
                                  <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => {
                                    showModalConfirm(`Delete category "${cat.name}"?`, async () => {
                                      const res = await fetch(`/api/categories/${cat._id}`, { method: 'DELETE', credentials: 'include' });
                                      const data = await res.json();
                                      if (!res.ok) showModalAlert(data.message || 'Delete failed', 'Error', 'danger');
                                      else { showModalAlert('Category deleted', 'Success', 'success'); loadAllAdminData(); }
                                    }, 'Delete Category', 'danger');
                                  }}>Delete</button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 5. PRODUCTS -> BRANDS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Products' && activeSubMenu === 'Brands' && (
                <div className="admin-grid-split">
                  <div>
                    <h3>🏷️ Create Brand Portal</h3>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      if (!newBrand.name) return;
                      setBrands([...brands, { id: 'br_' + Date.now(), name: newBrand.name, logo: '🏷️', banner: 'banner.jpg' }]);
                      setNewBrand({ name: '', logo: '', banner: '' });
                      showModalAlert('Brand registered!', 'Success', 'success');
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                      <div className="form-group">
                        <label className="form-label">Brand Name</label>
                        <input type="text" className="form-input" required value={newBrand.name} onChange={e => setNewBrand({ ...newBrand, name: e.target.value })} placeholder="e.g. Rajshahi Gardens" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Brand Logo Icon</label>
                        <input type="text" className="form-input" value={newBrand.logo} onChange={e => setNewBrand({ ...newBrand, logo: e.target.value })} placeholder="e.g. 🥭" />
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Save Brand</button>
                    </form>
                  </div>

                  <div>
                    <h3>Registered Brands</h3>
                    <div className="admin-grid-2" style={{ marginTop: '1.25rem' }}>
                      {brands.map(b => (
                        <div key={b.id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <span style={{ fontSize: '2rem' }}>{b.logo}</span>
                          <div>
                            <strong style={{ display: 'block' }}>{b.name}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status: Certified Safe Vendor</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 6. PRODUCTS -> ATTRIBUTES TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Products' && activeSubMenu === 'Attributes' && (
                <div className="admin-grid-split">
                  <div>
                    <h3>🎨 Define Attributes (Weight, Size, Color)</h3>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      if (!newAttr.name || !newAttr.values) return;
                      setAttributes([...attributes, { id: 'attr_' + Date.now(), name: newAttr.name, values: newAttr.values.split(',').map(v => v.trim()) }]);
                      setNewAttr({ name: '', values: '' });
                      showModalAlert('Attribute saved!', 'Success', 'success');
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                      <div className="form-group">
                        <label className="form-label">Attribute Name</label>
                        <input type="text" className="form-input" required value={newAttr.name} onChange={e => setNewAttr({ ...newAttr, name: e.target.value })} placeholder="e.g. Jar Volume" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Values (Comma separated)</label>
                        <input type="text" className="form-input" required value={newAttr.values} onChange={e => setNewAttr({ ...newAttr, values: e.target.value })} placeholder="e.g. 250g, 500g, 1 Kg" />
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Save Attribute</button>
                    </form>
                  </div>

                  <div>
                    <h3>Configured Attributes</h3>
                    <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {attributes.map(attr => (
                        <div key={attr.id} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                          <strong>{attr.name}</strong>
                          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                            {attr.values.map(val => (
                              <span key={val} className="ticket-badge resolved" style={{ fontSize: '0.8rem' }}>{val}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 8. ORDERS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Orders' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '2px solid var(--border-color)', marginBottom: '1.5rem', paddingBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', gap: '1.25rem' }}>
                      <h3 
                        onClick={() => setOrderTab('Successful')}
                        style={{ cursor: 'pointer', margin: 0, color: orderTab === 'Successful' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: orderTab === 'Successful' ? '3px solid var(--primary)' : 'none', paddingBottom: '0.5rem' }}
                      >
                        🛒 Orders ({orders.length}){unseenOrders > 0 ? ` · ${unseenOrders} new` : ''}
                      </h3>
                      <h3 
                        onClick={() => setOrderTab('Abandoned')}
                        style={{ cursor: 'pointer', margin: 0, color: orderTab === 'Abandoned' ? '#ef4444' : 'var(--text-muted)', borderBottom: orderTab === 'Abandoned' ? '3px solid #ef4444' : 'none', paddingBottom: '0.5rem' }}
                      >
                        ⚠️ Abandoned Carts ({abandonedCarts.length})
                      </h3>
                    </div>
                    <button
                      className="btn btn-outline"
                      style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                      onClick={async () => {
                        const res = await fetch('/api/orders/admin/export.csv', { credentials: 'include' });
                        if (!res.ok) {
                          showModalAlert('Could not export orders', 'Error', 'danger');
                          return;
                        }
                        const blob = await res.blob();
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `amaira-orders-${new Date().toISOString().slice(0, 10)}.csv`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                    >
                      Export Orders CSV
                    </button>
                  </div>

                  {orderTab === 'Successful' && (() => {
                    const statusOptions = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
                    const statusCounts = statusOptions.reduce((counts, status) => {
                      counts[status] = orders.filter((order) => order.order_status === status).length;
                      return counts;
                    }, {});
                    const query = orderSearch.trim().toLowerCase();
                    const visibleOrders = orders.filter((order) => {
                      if (orderStatusFilter !== 'all' && order.order_status !== orderStatusFilter) return false;
                      const orderDate = dhakaDateKey(order.created_at);
                      if (orderDateFrom && orderDate && orderDate < orderDateFrom) return false;
                      if (orderDateTo && orderDate && orderDate > orderDateTo) return false;
                      if (!query) return true;
                      const haystack = [
                        order.order_number,
                        order.customer_snapshot?.name,
                        order.customer_snapshot?.phone,
                      ].join(' ').toLowerCase();
                      return haystack.includes(query);
                    });
                    return (
                    <div>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                      <input className="form-input" value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Search order no, name, or phone" style={{ flex: '1 1 220px' }} />
                      <select className="form-input" value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)} style={{ flex: '0 1 180px' }}>
                        <option value="all">All statuses ({orders.length})</option>
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>{orderStatusLabel(status)} ({statusCounts[status]})</option>
                        ))}
                      </select>
                      <input className="form-input" type="date" value={orderDateFrom} onChange={(e) => setOrderDateFrom(e.target.value)} aria-label="From date" style={{ flex: '0 1 160px' }} />
                      <input className="form-input" type="date" value={orderDateTo} onChange={(e) => setOrderDateTo(e.target.value)} aria-label="To date" style={{ flex: '0 1 160px' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                      <button type="button" className="btn btn-outline" style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }} onClick={() => setOrderStatusFilter('all')}>All ({orders.length})</button>
                      {statusOptions.map((status) => (
                        <button key={status} type="button" className="btn btn-outline" style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', borderColor: orderStatusFilter === status ? 'var(--primary)' : undefined }} onClick={() => setOrderStatusFilter(status)}>
                          {orderStatusLabel(status)} ({statusCounts[status]})
                        </button>
                      ))}
                    </div>
                    <div className="admin-table-container" style={{ marginTop: '1rem', overflowX: 'auto' }}>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Order ID &amp; Date</th>
                            <th>Customer &amp; Quick Contact</th>
                            <th>Items</th>
                            <th>Payment &amp; TrxID</th>
                            <th>Total</th>
                            <th>Status &amp; Courier</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                        {visibleOrders.length === 0 && (
                          <tr><td colSpan="7" className="text-center">No orders match these filters.</td></tr>
                        )}
                        {visibleOrders.map(o => {
                          const phoneClean = (o.customer_snapshot?.phone || '').replace(/[\s-]/g, '');
                          const waPhone = phoneClean.startsWith('0') ? `88${phoneClean}` : phoneClean;
                          const bdDate = formatDhakaDateTime(o.created_at);
                          return (
                          <tr key={o._id}>
                            <td>
                              <strong className="admin-order-number">{o.order_number}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{bdDate}</div>
                              {o.source && o.source !== 'website' && (
                                <span style={{ fontSize: '0.68rem', background: '#e0f2fe', color: '#0369a1', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>{o.source}</span>
                              )}
                            </td>
                            <td>
                              <strong>{o.customer_snapshot?.name}</strong>
                              <div style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                                <span>{o.customer_snapshot?.phone}</span>
                                {phoneClean && (
                                  <>
                                    <a href={`tel:${phoneClean}`} title="Call Customer" style={{ background: '#e0f2fe', color: '#0369a1', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.72rem', textDecoration: 'none', fontWeight: '600' }}>📞 Call</a>
                                    <a href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Assalamu Alaikum ${o.customer_snapshot?.name || ''}, regarding your Amaira Fruits order ${o.order_number}:`)}`} target="_blank" rel="noopener noreferrer" title="WhatsApp Customer" style={{ background: '#dcfce7', color: '#15803d', padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.72rem', textDecoration: 'none', fontWeight: '600' }}>💬 WA</a>
                                    <button
                                      type="button"
                                      className="btn btn-outline"
                                      style={{ padding: '0.1rem 0.4rem', fontSize: '0.72rem' }}
                                      onClick={async () => {
                                        const phone = phoneClean.startsWith('88') ? phoneClean.slice(2) : phoneClean;
                                        if (!phone) return;
                                        if (!window.confirm(`Blacklist ${phone}? Future orders from this phone will be rejected.`)) return;
                                        try {
                                          const next = Array.from(new Set([...blacklistedPhones, phone]));
                                          const res = await fetch('/api/settings', {
                                            method: 'PUT',
                                            credentials: 'include',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ blacklistedPhones: next })
                                          });
                                          const data = await res.json();
                                          if (!res.ok) throw new Error(data.message || 'Failed to blacklist phone');
                                          setBlacklistedPhones(data.blacklistedPhones || next);
                                          showModalAlert(`${phone} is blacklisted.`, 'Blacklist Updated', 'success');
                                        } catch (err) {
                                          showModalAlert(err.message, 'Blacklist Failed', 'error');
                                        }
                                      }}
                                    >
                                      Blacklist
                                    </button>
                                  </>
                                )}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                📍 {formatAddress(o.customer_snapshot) || '—'}
                              </div>
                            </td>
                            <td>
                              {o.items?.map((item, idx) => (
                                <div key={idx} style={{ marginBottom: '0.25rem', fontSize: '0.85rem' }}>
                                  {item.product_name || item.productTitle}
                                  <div style={{ fontSize: '0.73rem', color: 'var(--accent-hover)' }}>
                                    {item.variant_name || item.variant} × {item.quantity_kg || item.quantity}
                                  </div>
                                </div>
                              ))}
                            </td>
                            <td>
                              <div style={{ fontSize: '0.8rem', fontWeight: '600' }}>
                                {paymentMethodLabel(o.payment_method)}
                              </div>
                              <span className={`ticket-badge ${o.payment_status === 'paid' ? 'resolved' : 'open'}`} style={{ fontSize: '0.7rem' }}>
                                {paymentStatusLabel(o.payment_status)}
                              </span>
                              {o.payment_details?.transaction_id && (
                                <div style={{ fontSize: '0.72rem', color: '#e2136e', marginTop: '0.2rem' }}>
                                  TrxID: <strong>{o.payment_details.transaction_id}</strong>
                                  {o.payment_details.sender_number && <div>From: {o.payment_details.sender_number}</div>}
                                </div>
                              )}
                            </td>
                            <td><strong>৳{o.total}</strong></td>
                            <td>
                              <select 
                                className="form-input" 
                                style={{ padding: '0.25rem', fontSize: '0.8rem', width: '115px', marginBottom: '0.35rem' }}
                                value={o.order_status}
                                onChange={(e) => {
                                  const nextStatus = e.target.value;
                                  if (window.confirm(`Change order ${o.order_number} status to "${nextStatus}"?`)) {
                                    handleOrderStatusUpdate(o._id, nextStatus);
                                  }
                                }}
                              >
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="processing">Processing</option>
                                <option value="shipped">Shipped</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="returned">Returned</option>
                              </select>
                              {o.courier_info?.tracking_code ? (
                                <div style={{ fontSize: '0.72rem', color: '#0369a1' }}>
                                  🚚 {o.courier_info.provider}: <strong>{o.courier_info.tracking_code}</strong>
                                </div>
                              ) : (
                                <button
                                  onClick={async () => {
                                    if (!window.confirm(`Push order ${o.order_number} to Steadfast Courier?`)) return;
                                    try {
                                      const apiUrl = '';
                                      const res = await fetch(`${apiUrl}/api/orders/${o._id}/courier/steadfast`, {
                                        method: 'POST',
                                        credentials: 'include'
                                      });
                                      const data = await res.json();
                                      if (!res.ok) throw new Error(data.message || 'Courier push failed');
                                      showModalAlert(`Pushed to Steadfast! Tracking: ${data.courier_info?.tracking_code}`, 'Courier Dispatched', 'success');
                                      loadAllAdminData();
                                    } catch (err) {
                                      showModalAlert(err.message, 'Courier Error', 'error');
                                    }
                                  }}
                                  className="btn btn-outline admin-steadfast-btn"
                                  style={{ padding: '0.2rem 0.45rem', fontSize: '0.7rem', display: 'inline-block' }}
                                >
                                  🚚 Send to Steadfast
                                </button>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                                <button onClick={() => { setSelectedOrder(o); setShowPackingSlip(false); }} className="btn btn-outline" style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem' }}>
                                  Invoice 🖨️
                                </button>
                                <button onClick={() => { setSelectedOrder(o); setShowPackingSlip(true); }} className="btn btn-outline" style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem' }}>
                                  Slip
                                </button>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                    </div>
                    );
                  })()}

                  {orderTab === 'Abandoned' && (
                    <div>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', margin: '1rem 0' }}>
                      <label style={{ fontSize: '0.85rem' }}>Clear carts older than</label>
                      <input className="form-input" type="number" min="1" value={abandonedClearDays} onChange={(e) => setAbandonedClearDays(Number(e.target.value) || 1)} style={{ width: '90px' }} />
                      <span style={{ fontSize: '0.85rem' }}>days</span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={async () => {
                          if (!window.confirm(`Delete abandoned carts older than ${abandonedClearDays} days?`)) return;
                          try {
                            const res = await fetch(`/api/orders/admin/abandoned-carts?olderThanDays=${abandonedClearDays}`, { method: 'DELETE', credentials: 'include' });
                            const data = await res.json();
                            if (!res.ok) throw new Error(data.message || 'Failed to clear abandoned carts');
                            showModalAlert(`Deleted ${data.deletedCount || 0} abandoned carts.`, 'Abandoned Carts Cleared', 'success');
                            loadAllAdminData();
                          } catch (err) {
                            showModalAlert(err.message, 'Delete Failed', 'error');
                          }
                        }}
                      >
                        Clear Old Carts
                      </button>
                    </div>
                    <div className="admin-table-container">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Customer Details</th>
                            <th>Product Details</th>
                            <th>Cart Total</th>
                            <th>Failed Date & Time</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {abandonedCarts.length === 0 && (
                            <tr><td colSpan="5" className="text-center">No abandoned carts right now.</td></tr>
                          )}
                          {abandonedCarts.map(cart => (
                            <tr key={cart._id}>
                              <td>
                                <strong>{cart.customerName}</strong>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>📞 {cart.phone}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                  📍 {cart.shippingAddress}, {cart.district}
                                </div>
                              </td>
                              <td>
                                {cart.items?.map((item, idx) => (
                                  <div key={idx} style={{ marginBottom: '0.25rem' }}>
                                    {item.product_name}
                                    <div style={{ fontSize: '0.75rem', color: 'var(--accent-hover)' }}>Variant: {item.variant_name} · Qty: {item.quantity_kg}</div>
                                  </div>
                                ))}
                              </td>
                              <td>
                                <strong>৳{cart.cartValue}</strong>
                              </td>
                              <td>
                                <div style={{ fontSize: '0.85rem' }}>
                                  {new Date(cart.lastUpdatedAt).toLocaleDateString()}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#ef4444' }}>
                                  {new Date(cart.lastUpdatedAt).toLocaleTimeString()}
                                </div>
                              </td>
                              <td>
                                <a 
                                  href={`https://wa.me/88${cart.phone?.replace(/[^0-9]/g, '')}?text=Hi%20${cart.customerName},%20we%20noticed%20you%20left%20some%20delicious%20fruits%20in%20your%20cart%20at%20Amaira%20Fruits!%20Need%20any%20help%20completing%20your%20order?`}
                                  target="_blank" rel="noopener noreferrer"
                                  className="btn btn-outline" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', borderColor: '#25D366', color: '#25D366' }}
                                >
                                  Follow Up 💬
                                </a>
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', marginLeft: '0.35rem' }}
                                  onClick={async () => {
                                    if (!window.confirm('Delete this abandoned cart?')) return;
                                    try {
                                      const res = await fetch(`/api/orders/admin/abandoned-carts/${cart._id}`, { method: 'DELETE', credentials: 'include' });
                                      const data = await res.json();
                                      if (!res.ok) throw new Error(data.message || 'Failed to delete abandoned cart');
                                      loadAllAdminData();
                                    } catch (err) {
                                      showModalAlert(err.message, 'Delete Failed', 'error');
                                    }
                                  }}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    </div>
                  )}
                </div>
              )}

              {/* =============================================================== */}
              {/* 9. CUSTOMERS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Customers' && (
                <div>
                  <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid var(--border-color)', marginBottom: '1.5rem', paddingBottom: '0.5rem' }}>
                    <h3 
                      onClick={() => setCustomerTab('Successful')}
                      style={{ cursor: 'pointer', margin: 0, color: customerTab === 'Successful' ? 'var(--primary)' : 'var(--text-muted)', borderBottom: customerTab === 'Successful' ? '3px solid var(--primary)' : 'none', paddingBottom: '0.5rem' }}
                    >
                      🌟 Successful Orders
                    </h3>
                    <h3 
                      onClick={() => setCustomerTab('Abandoned')}
                      style={{ cursor: 'pointer', margin: 0, color: customerTab === 'Abandoned' ? '#ef4444' : 'var(--text-muted)', borderBottom: customerTab === 'Abandoned' ? '3px solid #ef4444' : 'none', paddingBottom: '0.5rem' }}
                    >
                      🛒 Abandoned Carts
                    </h3>
                  </div>

                  {customerTab === 'Successful' && (
                    <div className="admin-table-container">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Customer Name</th>
                            <th>Phone</th>
                            <th>District</th>
                            <th>Shipping Address</th>
                            <th>Total Orders</th>
                            <th>Lifetime Value</th>
                            <th>Last Order Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {customers.length === 0 && (
                            <tr><td colSpan="7" className="text-center">No successful customers found.</td></tr>
                          )}
                          {customers.map(cust => (
                            <tr key={cust._id}>
                              <td><strong>{cust.customerName}</strong></td>
                              <td>{cust.phone}</td>
                              <td>{cust.district}</td>
                              <td><div style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cust.shippingAddress}</div></td>
                              <td><span style={{ fontWeight: 'bold' }}>{cust.totalOrders}</span></td>
                              <td><span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>৳ {cust.totalSpent}</span></td>
                              <td>{formatDhakaDateTime(cust.lastOrderDate)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {customerTab === 'Abandoned' && (
                    <div className="admin-table-container">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Customer Info</th>
                            <th>District / Address</th>
                            <th>Cart Value</th>
                            <th>Items Left Behind</th>
                            <th>Last Attempted At</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {abandonedCarts.length === 0 && (
                            <tr><td colSpan="6" className="text-center">No abandoned carts right now.</td></tr>
                          )}
                          {abandonedCarts.map(cart => (
                            <tr key={cart._id}>
                              <td>
                                <strong>{cart.customerName}</strong>
                                <div style={{ fontSize: '0.85rem', color: '#ef4444', fontWeight: 'bold' }}>{cart.phone}</div>
                              </td>
                              <td>
                                <div>{cart.district}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cart.shippingAddress}</div>
                              </td>
                              <td>
                                <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>৳ {cart.cartTotal}</span>
                                <div style={{ fontSize: '0.7rem' }}>+ ৳ {cart.shippingFee} Shipping</div>
                              </td>
                              <td>
                                <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  {cart.items.map((item, idx) => (
                                    <li key={idx}>{item.quantity_kg}x {item.product_name} ({item.variant_name})</li>
                                  ))}
                                </ul>
                              </td>
                              <td>
                                {new Date(cart.lastAttemptedAt).toLocaleString()}
                              </td>
                              <td>
                                <a href={`tel:${cart.phone}`} className="btn btn-primary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem', textDecoration: 'none' }}>
                                  📞 Call
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* =============================================================== */}
              {/* 10. REVIEWS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Reviews' && (
                <div>
                  <h3>⭐ Customer Review Feed</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
                    {reviews.length === 0 ? (
                      <div style={{ padding: '2rem', border: '1px dashed var(--border-color)', borderRadius: '0.75rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No reviews yet
                      </div>
                    ) : reviews.map(rev => (
                      <div key={rev.id} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <strong>{rev.user}</strong>
                          <span className={`ticket-badge ${rev.status === 'Approved' ? 'resolved' : 'open'}`}>{rev.status}</span>
                        </div>
                        <p style={{ fontSize: '0.9rem', margin: 0 }}>{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 11. COUPONS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Coupons' && (
                <div className="admin-grid-split">
                  <div>
                    <h3>{isEditingCoupon ? '📝 Edit Coupon' : '🎟️ Create Promo Coupon'}</h3>
                    <form onSubmit={handleCouponSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                      <div className="form-group">
                        <label className="form-label">Coupon Code *</label>
                        <input type="text" className="form-input" required value={couponForm.code} onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} placeholder="e.g. MANGO10" />
                      </div>
                      <div className="admin-grid-2">
                        <div className="form-group">
                          <label className="form-label">Discount Type *</label>
                          <select className="form-input" value={couponForm.type} onChange={e => setCouponForm({ ...couponForm, type: e.target.value })}>
                            <option value="Fixed">Flat Taka Off</option>
                            <option value="Percentage">Percentage Off</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Discount Value *</label>
                          <input type="number" className="form-input" required value={couponForm.amount} onChange={e => setCouponForm({ ...couponForm, amount: e.target.value })} placeholder="e.g. 100" />
                        </div>
                      </div>
                      <div className="admin-grid-2">
                        <div className="form-group">
                          <label className="form-label">Min Purchase (৳)</label>
                          <input type="number" className="form-input" value={couponForm.min_purchase} onChange={e => setCouponForm({ ...couponForm, min_purchase: e.target.value })} placeholder="e.g. 500" />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Max Discount (৳)</label>
                          <input type="number" className="form-input" value={couponForm.max_discount} onChange={e => setCouponForm({ ...couponForm, max_discount: e.target.value })} placeholder="For percentage only" />
                        </div>
                      </div>
                      <div className="admin-grid-2">
                        <div className="form-group">
                          <label className="form-label">Expiry Date</label>
                          <input type="date" className="form-input" value={couponForm.expiry_date} onChange={e => setCouponForm({ ...couponForm, expiry_date: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Usage Limit</label>
                          <input type="number" className="form-input" value={couponForm.usage_limit} onChange={e => setCouponForm({ ...couponForm, usage_limit: e.target.value })} placeholder="Max total redemptions" />
                        </div>
                      </div>
                      <div className="form-group">
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                          <input type="checkbox" checked={couponForm.active} onChange={e => setCouponForm({ ...couponForm, active: e.target.checked })} />
                          <strong>Coupon is Active</strong>
                        </label>
                      </div>
                      <div style={{ display: 'flex', gap: '1rem' }}>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>{isEditingCoupon ? 'Save Changes' : 'Publish Coupon'}</button>
                        {isEditingCoupon && (
                          <button type="button" className="btn btn-outline" onClick={resetCouponForm}>Cancel</button>
                        )}
                      </div>
                    </form>
                  </div>

                  <div>
                    <h3>Active Store Coupons</h3>
                    <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {coupons.map(cop => (
                        <div key={cop._id} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: cop.active ? '#fff' : '#f9f9f9', opacity: cop.active ? 1 : 0.6 }}>
                          <div>
                            <span className="coupon-code" style={{ fontSize: '1.1rem' }}>{cop.code}</span>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                              {cop.type === 'Percentage' ? `${cop.amount}% Off` : `৳${cop.amount} Off`}
                              {cop.min_purchase > 0 && ` | Min ৳${cop.min_purchase}`}
                              <br/>
                              Usage: {cop.usage_count} {cop.usage_limit ? `/ ${cop.usage_limit}` : ''}
                              {cop.expiry_date && ` | Exp: ${new Date(cop.expiry_date).toLocaleDateString()}`}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button onClick={() => toggleCouponStatus(cop)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                                {cop.active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button onClick={() => startEditCoupon(cop)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>Edit</button>
                              <button onClick={() => deleteCoupon(cop._id)} className="btn btn-accent" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', backgroundColor: '#e62c2c' }}>Delete</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 12. FLASH SALES TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Flash Sales' && (
                <div>
                  <h3>⚡ Active Flash Sale Events</h3>
                  <div style={{ marginTop: '1.5rem', padding: '1.5rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', backgroundColor: '#fffde7' }}>
                    {flashSales.map(fs => (
                      <div key={fs.title} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <strong>{fs.title}</strong>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Event Active: {fs.start} to {fs.end}</div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'red' }}>-{fs.discount}% OFF Site-wide</span>
                          <button onClick={() => {
                            setFlashSales(prev => prev.map(f => f.title === fs.title ? { ...f, active: !f.active } : f));
                            showModalAlert('Event updated successfully', 'Success', 'success');
                          }} className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                            {fs.active ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 style={{ marginTop: '3rem', fontSize: '1.2rem' }}>Create New Campaign</h3>
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: '0.75rem', padding: '1.5rem', marginTop: '1rem', maxWidth: '500px' }}>
                    <div className="form-group">
                      <label className="form-label">Campaign Name</label>
                      <input type="text" className="form-input" placeholder="e.g. Eid Fruits Bonanza" />
                    </div>
                    <div className="form-group" style={{ marginTop: '0.75rem' }}>
                      <label className="form-label">Discount Percentage (%)</label>
                      <input type="number" className="form-input" placeholder="e.g. 10" />
                    </div>
                    <button onClick={() => showModalAlert('New Campaign saved under Draft.', 'Campaign Scheduled', 'success')} className="btn btn-primary" style={{ marginTop: '1.25rem' }}>Schedule Campaign</button>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 13. SHIPPING TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Shipping' && (
                <div style={{ maxWidth: '640px' }}>
                  <h3>🚚 Shipping Configuration &amp; Courier Setup</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
                    
                    <div className="form-group">
                      <label className="form-label">Inside Dhaka Delivery Charge (৳)</label>
                      <input 
                        type="number" className="form-input" value={shippingConfig.dhakaCharge ?? 80}
                        onChange={e => setShippingConfig({ ...shippingConfig, dhakaCharge: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Sub-Dhaka Delivery Charge (Gazipur, Narayanganj, Savar, Keraniganj) (৳)</label>
                      <input 
                        type="number" className="form-input" value={shippingConfig.subDhakaCharge ?? 110}
                        onChange={e => setShippingConfig({ ...shippingConfig, subDhakaCharge: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Outside Dhaka Delivery Charge (৳)</label>
                      <input 
                        type="number" className="form-input" value={shippingConfig.outsideDhakaCharge ?? 150}
                        onChange={e => setShippingConfig({ ...shippingConfig, outsideDhakaCharge: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Weight-Based Extra Charge per Kg above 5kg (৳, 0 = disabled)</label>
                      <input 
                        type="number" className="form-input" value={shippingConfig.weightExtraPerKg ?? 0}
                        onChange={e => setShippingConfig({ ...shippingConfig, weightExtraPerKg: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Courier Partner Selection</label>
                      <select className="form-input" value={shippingConfig.courierName || 'Steadfast'} onChange={e => setShippingConfig({ ...shippingConfig, courierName: e.target.value })}>
                        <option value="Steadfast">Steadfast Courier API</option>
                        <option value="Pathao">Pathao Delivery API</option>
                      </select>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                        🔒 Courier API keys (<code>STEADFAST_API_KEY</code> / <code>STEADFAST_SECRET_KEY</code>) are stored securely on the server in <code>Server/.env</code> and never exposed to the browser.
                      </p>
                    </div>

                    <button
                      onClick={async () => {
                        try {
                          const apiUrl = '';
                          const res = await fetch(`${apiUrl}/api/settings`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ shipping: shippingConfig })
                          });
                          if (!res.ok) throw new Error('Failed to save shipping settings');
                          showModalAlert('Shipping charges & courier settings saved to database!', 'Shipping Settings Saved', 'success');
                        } catch (err) {
                          showModalAlert(err.message, 'Save Failed', 'error');
                        }
                      }}
                      className="btn btn-primary"
                      style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }}
                    >
                      Save Shipping Configurations
                    </button>

                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 14. PAYMENTS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Payments' && (
                <div style={{ maxWidth: '640px' }}>
                  <h3>💳 Payment Methods &amp; Partial Advance Settings</h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
                    
                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>Cash on Delivery (COD)</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pay in cash when fresh fruits arrive</div>
                      </div>
                      <input type="checkbox" checked={paymentConfig.codEnabled !== false} onChange={e => setPaymentConfig({ ...paymentConfig, codEnabled: e.target.checked })} />
                    </div>

                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <strong>bKash (Send Money)</strong>
                        <input type="checkbox" checked={!!paymentConfig.bkashEnabled} onChange={e => setPaymentConfig({ ...paymentConfig, bkashEnabled: e.target.checked })} />
                      </div>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="bKash Personal/Merchant Number"
                        value={paymentConfig.bkashNumber || paymentConfig.bkashMerchant || ''}
                        onChange={e => setPaymentConfig({ ...paymentConfig, bkashNumber: e.target.value })}
                      />
                    </div>

                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <strong>Nagad (Send Money)</strong>
                        <input type="checkbox" checked={!!paymentConfig.nagadEnabled} onChange={e => setPaymentConfig({ ...paymentConfig, nagadEnabled: e.target.checked })} />
                      </div>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Nagad Personal/Merchant Number"
                        value={paymentConfig.nagadNumber || paymentConfig.nagadMerchant || ''}
                        onChange={e => setPaymentConfig({ ...paymentConfig, nagadNumber: e.target.value })}
                      />
                    </div>

                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div>
                          <strong>Partial Advance for COD Perishable Orders</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Require a small advance via bKash/Nagad to confirm COD fruit crates</div>
                        </div>
                        <input type="checkbox" checked={!!paymentConfig.partialAdvanceEnabled} onChange={e => setPaymentConfig({ ...paymentConfig, partialAdvanceEnabled: e.target.checked })} />
                      </div>
                      {paymentConfig.partialAdvanceEnabled && (
                        <input
                          type="number"
                          className="form-input"
                          placeholder="Advance Amount (৳)"
                          value={paymentConfig.partialAdvanceAmount ?? 200}
                          onChange={e => setPaymentConfig({ ...paymentConfig, partialAdvanceAmount: parseInt(e.target.value) || 0 })}
                        />
                      )}
                    </div>

                    <button
                      onClick={async () => {
                        try {
                          const apiUrl = '';
                          const res = await fetch(`${apiUrl}/api/settings`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ payment: paymentConfig })
                          });
                          if (!res.ok) throw new Error('Failed to save payment settings');
                          showModalAlert('Payment settings saved to database!', 'Payment Settings Saved', 'success');
                        } catch (err) {
                          showModalAlert(err.message, 'Save Failed', 'error');
                        }
                      }}
                      className="btn btn-primary"
                      style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }}
                    >
                      Save Payment Settings
                    </button>

                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 15. MARKETING TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Marketing' && (
                <div style={{ maxWidth: '600px' }}>
                  <h3>📣 Marketing Broadcast & Promotions</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                    
                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <h4>📧 Newsletter Draft Broadcast</h4>
                      <input type="text" className="form-input" style={{ margin: '0.5rem 0' }} placeholder="Subject line: Seasonal Rajshahi Mangoes Preorder Now!" />
                      <textarea className="form-input" rows="3" placeholder="Compose promo email message..." />
                      <button onClick={() => showModalAlert('Newsletter broadcasted to all customer addresses!', 'Broadcast Completed', 'success')} className="btn btn-outline" style={{ marginTop: '0.75rem', fontSize: '0.8rem' }}>Send to email list</button>
                    </div>

                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <h4>💬 Bulk SMS Campaigner</h4>
                      <textarea className="form-input" rows="2" style={{ marginTop: '0.5rem' }} placeholder="Promo SMS: Enjoy 10% Eid Discount. Use code EIDMNG10. Visit Amaira Fruits." />
                      <button onClick={() => showModalAlert('SMS broadcast triggered!', 'Broadcast Completed', 'success')} className="btn btn-outline" style={{ marginTop: '0.75rem', fontSize: '0.8rem' }}>Launch SMS campaign</button>
                    </div>

                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 16. REPORTS & ANALYTICS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Reports' && (() => {
                const totals = reports?.totals || {};
                const monthlyRows = reports?.monthly || [];
                const dailyRows = reports?.daily || [];

                const exportReportsCsv = () => {
                  const headers = ['Month', 'Valid Orders', 'Delivered Orders', 'Sales (BDT)', 'Delivered Revenue (BDT)'];
                  const rows = monthlyRows.map(r => [r.month, r.orders, r.delivered, r.sales, r.deliveredRevenue]);
                  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `amaira-fruits-report-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                };

                return (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                      <h3 style={{ margin: 0 }}>Financial Sales &amp; Audit Report</h3>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={exportReportsCsv} className="btn btn-outline" style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}>
                          Export Monthly CSV
                        </button>
                        <button
                          className="btn btn-outline"
                          style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                          onClick={async () => {
                            const res = await fetch('/api/orders/admin/export.csv', { credentials: 'include' });
                            const blob = await res.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `amaira-orders-${new Date().toISOString().slice(0, 10)}.csv`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                        >
                          Export Orders CSV
                        </button>
                      </div>
                    </div>
                    <div className="admin-grid-4" style={{ marginTop: '1.25rem' }}>
                      <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Valid sales</div><strong>৳ {Number(totals.grossSales || 0).toLocaleString()}</strong></div>
                      <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Delivered revenue</div><strong>৳ {Number(totals.deliveredRevenue || 0).toLocaleString()}</strong></div>
                      <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Collected COD</div><strong>৳ {Number(totals.collectedCod || 0).toLocaleString()}</strong></div>
                      <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pending COD</div><strong>৳ {Number(totals.pendingCod || 0).toLocaleString()}</strong></div>
                    </div>
                    <p style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Cancelled and returned orders are excluded from sales totals. Valid orders: {totals.validOrders || 0}. Paid online: ৳ {Number(totals.paidOnline || 0).toLocaleString()}.
                    </p>
                    <h4 style={{ marginTop: '1.5rem' }}>Daily sales</h4>
                    <div className="admin-table-container" style={{ marginTop: '0.75rem' }}>
                      <table className="admin-table">
                        <thead>
                          <tr><th>Date</th><th>Orders</th><th>Sales</th><th>Delivered</th></tr>
                        </thead>
                        <tbody>
                          {dailyRows.length === 0 ? (
                            <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No orders recorded yet.</td></tr>
                          ) : dailyRows.map(row => (
                            <tr key={row.date}><td>{row.date}</td><td>{row.orders}</td><td>৳ {Number(row.sales || 0).toLocaleString()}</td><td>{row.delivered}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <h4 style={{ marginTop: '1.5rem' }}>Monthly sales</h4>
                    <div className="admin-table-container" style={{ marginTop: '0.75rem' }}>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Reporting Month</th>
                            <th>Valid Orders</th>
                            <th>Delivered</th>
                            <th>Sales</th>
                            <th>Delivered Revenue</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthlyRows.length === 0 ? (
                            <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No orders recorded yet.</td></tr>
                          ) : monthlyRows.map(row => (
                            <tr key={row.month}>
                              <td><strong>{row.month}</strong></td>
                              <td>{row.orders}</td>
                              <td>{row.delivered}</td>
                              <td><strong>৳ {Number(row.sales || 0).toLocaleString()}</strong></td>
                              <td>৳ {Number(row.deliveredRevenue || 0).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* =============================================================== */}
              {/* 17. BLOG TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Blog' && (
                <div className="admin-grid-split">
                  <div>
                    <h3>📝 Compose Article</h3>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      if (!newBlog.title) return;
                      setBlogs([...blogs, { id: 'bl_' + Date.now(), title: newBlog.title, category: newBlog.category || 'General', views: 0, author: newBlog.author || 'Staff' }]);
                      setNewBlog({ title: '', category: '', content: '', author: '' });
                      showModalAlert('Article published!', 'Success', 'success');
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                      <div className="form-group">
                        <label className="form-label">Article Title</label>
                        <input type="text" className="form-input" required value={newBlog.title} onChange={e => setNewBlog({ ...newBlog, title: e.target.value })} placeholder="e.g. How to select ripe mangoes" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Category</label>
                        <input type="text" className="form-input" value={newBlog.category} onChange={e => setNewBlog({ ...newBlog, category: e.target.value })} placeholder="e.g. Healthy Eating" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Content Body</label>
                        <textarea className="form-input" rows="4" placeholder="Write markdown contents..." />
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Publish Article</button>
                    </form>
                  </div>

                  <div>
                    <h3>Live Articles</h3>
                    <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {blogs.map(b => (
                        <div key={b.id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong>{b.title}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Category: {b.category} · Author: {b.author}</div>
                          </div>
                          <span className="ticket-badge resolved" style={{ fontSize: '0.8rem' }}>👁️ {b.views} Views</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 18. CMS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'CMS' && (
                <div style={{ maxWidth: '600px' }}>
                  <h3>🌐 Homepage Content Manager</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                    
                    <div className="form-group">
                      <label className="form-label">Hero Header Main Headline</label>
                      <input type="text" className="form-input" defaultValue="রাসায়নিক মুক্ত ও নিরাপদ আম এবং প্রিমিয়াম ড্রাইভ ফ্রুটস" />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Hero Header Bengali Subheadline</label>
                      <textarea className="form-input" rows="2" defaultValue="সরাসরি বাগান থেকে বাছাইকৃত শতভাগ প্রাকৃতিক সতেজতার নিশ্চয়তা।" />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Contact Address Footer</label>
                      <input type="text" className="form-input" defaultValue="অফিস: রাজশাহী সদর, বাংলাদেশ" />
                    </div>

                    <button onClick={() => showModalAlert('CMS updates saved to UI static cache!', 'CMS Updated', 'success')} className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: '1rem' }}>
                      Publish Content Updates
                    </button>

                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 19. SUPPORT TICKETS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Support' && (
                <div>
                  <h3>💬 Customer Support Desk</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
                    {tickets.map(t => (
                      <div key={t.id} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', backgroundColor: t.status === 'Resolved' ? '#fcfaf1' : '#ffffff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <strong>{t.id}: {t.subject}</strong>
                          <span className={`ticket-badge ${t.status === 'Resolved' ? 'resolved' : 'open'}`}>{t.status}</span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                          Customer Phone: {t.phone} · Opened: {new Date(t.createdAt).toLocaleDateString()}
                        </div>
                        <p style={{ fontSize: '0.9rem', margin: 0 }}>"{t.description}"</p>
                        
                        {t.reply && (
                          <div style={{ padding: '0.75rem', backgroundColor: '#f9f9f9', borderLeft: '3px solid var(--primary)', marginTop: '0.75rem', fontSize: '0.85rem' }}>
                            <strong>Amaira Support Reply:</strong> "{t.reply}"
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                              Replied: {new Date(t.repliedAt).toLocaleString()}
                            </div>
                          </div>
                        )}

                        {t.status !== 'Resolved' && (
                          <button 
                            onClick={() => {
                              setReplyTicketId(t.id);
                              setReplyTicketUserId(t.userMongoId);
                              setTicketReplyText('');
                            }}
                            className="btn btn-outline" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', marginTop: '1rem' }}
                          >
                            Reply & Resolve Ticket
                          </button>
                        )}
                      </div>
                    ))}
                    {tickets.length === 0 && (
                      <p style={{ color: 'var(--text-muted)' }}>No customer support tickets created yet.</p>
                    )}
                  </div>

                  <h3 style={{ marginTop: '3rem' }}>📧 Contact Form Messages</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem' }}>
                    {contactMessages.map(msg => (
                      <div key={msg._id} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', backgroundColor: '#ffffff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <strong>{msg.name}</strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <select 
                              value={msg.status || 'New Message'} 
                              onChange={(e) => updateContactMessageStatus(msg._id, e.target.value)}
                              style={{
                                padding: '0.2rem 0.5rem',
                                borderRadius: '4px',
                                border: '1px solid #ccc',
                                fontSize: '0.8rem',
                                backgroundColor: msg.status === 'Resolved' ? '#e6ffed' : msg.status === 'Replied' ? '#fff3cd' : '#fff',
                                cursor: 'pointer'
                              }}
                            >
                              <option value="New Message">New Message</option>
                              <option value="Replied">Replied</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {new Date(msg.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                          {msg.phone && <span>📞 {msg.phone}</span>}
                          {msg.email && <span>✉️ {msg.email}</span>}
                        </div>
                        <p style={{ fontSize: '0.9rem', margin: 0, padding: '0.75rem', backgroundColor: '#f9f9f9', borderRadius: '4px', borderLeft: '3px solid var(--primary)' }}>
                          "{msg.message}"
                        </p>
                        
                        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                          {msg.email && (
                            <a href={`mailto:${msg.email}`} className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                              Reply via Email
                            </a>
                          )}
                          {msg.phone && (
                            <a href={`https://wa.me/${msg.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', backgroundColor: '#25D366', color: 'white', border: 'none' }}>
                              Reply via WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                    {contactMessages.length === 0 && (
                      <p style={{ color: 'var(--text-muted)' }}>No contact messages found.</p>
                    )}
                  </div>

                  {/* Reply Dialog */}
                  {replyTicketId && (
                    <div style={{ marginTop: '2.5rem', padding: '1.5rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', backgroundColor: '#fafafa' }}>
                      <h4>✏️ Compose Ticket Reply for Ticket: {replyTicketId}</h4>
                      <form onSubmit={handleSupportTicketReplySubmit} style={{ marginTop: '1rem' }}>
                        <textarea 
                          className="form-input" rows="4" required
                          value={ticketReplyText} onChange={e => setTicketReplyText(e.target.value)}
                          placeholder="Write reply instructions or resolution details..."
                        />
                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                          <button type="submit" className="btn btn-primary">Submit Reply</button>
                          <button type="button" onClick={() => setReplyTicketId(null)} className="btn btn-outline">Cancel</button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* =============================================================== */}
              {/* 20. NOTIFICATIONS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Notifications' && (
                <div style={{ maxWidth: '600px' }}>
                  <h3>🔔 Notification Template Config</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                    <div className="form-group">
                      <label className="form-label">Default Order Confirmation SMS Template</label>
                      <textarea className="form-input" rows="3" defaultValue="প্রিয় {{customerName}}, আপনার অর্ডারটি সম্পন্ন হয়েছে। অর্ডার আইডি: {{orderID}}। ধন্যবাদ, আমাইরা ফ্রুটস।" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Default Delivery SMS Template</label>
                      <textarea className="form-input" rows="3" defaultValue="প্রিয় {{customerName}}, আপনার আমাইরা ফ্রুটসের অর্ডার আইডি {{orderID}} কুরিয়ারে পাঠানো হয়েছে। শীঘ্রই যোগাযোগ করবে।" />
                    </div>
                    <button onClick={() => showModalAlert('SMS alerts templates updated!', 'Templates Saved', 'success')} className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Save Templates</button>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 21. STAFF & ROLES TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Staff & Roles' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '3rem' }}>
                  <div>
                    <h3>🔐 Add Admin/Staff Profile</h3>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      if (!newStaff.name || !newStaff.email) return;
                      setStaff([...staff, {
                        name: newStaff.name,
                        email: newStaff.email,
                        role: newStaff.role,
                        modules: newStaff.modules.join(', ') || 'All'
                      }]);
                      setNewStaff({ name: '', email: '', role: 'Manager', modules: [] });
                      showModalAlert('Staff member invited!', 'Invitation Sent', 'success');
                    }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                      <div className="form-group">
                        <label className="form-label">Staff Full Name</label>
                        <input type="text" className="form-input" required value={newStaff.name} onChange={e => setNewStaff({ ...newStaff, name: e.target.value })} placeholder="e.g. Asad Ahmed" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input type="email" className="form-input" required value={newStaff.email} onChange={e => setNewStaff({ ...newStaff, email: e.target.value })} placeholder="e.g. asad@amaira.com" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Assigned Role</label>
                        <select className="form-input" value={newStaff.role} onChange={e => setNewStaff({ ...newStaff, role: e.target.value })}>
                          <option value="Admin">Admin</option>
                          <option value="Manager">Manager</option>
                          <option value="Order Manager">Order Manager</option>
                          <option value="Product Manager">Product Manager</option>
                        </select>
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Invite Staff</button>
                    </form>
                  </div>

                  <div>
                    <h3>Active Staff List</h3>
                    <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {staff.map(st => (
                        <div key={st.email} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <strong>{st.name}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{st.email}</div>
                          </div>
                          <div>
                            <span className="ticket-badge resolved">{st.role}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* 23. SYSTEM SETTINGS TAB */}
              {/* =============================================================== */}
              {activeMenu === 'Settings' && (
                <div style={{ maxWidth: '600px' }}>
                  <h3>🏪 Store Information</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.5rem', marginBottom: '2rem' }}>
                    <div className="form-group">
                      <label className="form-label">Store Name</label>
                      <input type="text" className="form-input" value={storeInfo.name} onChange={e => setStoreInfo({ ...storeInfo, name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Store Address</label>
                      <input type="text" className="form-input" value={storeInfo.address} onChange={e => setStoreInfo({ ...storeInfo, address: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input type="text" className="form-input" value={storeInfo.phone} onChange={e => setStoreInfo({ ...storeInfo, phone: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input type="email" className="form-input" value={storeInfo.email} onChange={e => setStoreInfo({ ...storeInfo, email: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Website</label>
                      <input type="text" className="form-input" value={storeInfo.website} onChange={e => setStoreInfo({ ...storeInfo, website: e.target.value })} />
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/settings', {
                            method: 'PUT',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ store: storeInfo })
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.message || 'Failed to save store information');
                          setStoreInfo(normalizeStoreInfo(data.store));
                          showModalAlert('Store information saved.', 'Store Information Saved', 'success');
                        } catch (err) {
                          showModalAlert(err.message, 'Save Failed', 'error');
                        }
                      }}
                      className="btn btn-primary"
                      style={{ alignSelf: 'flex-start' }}
                    >
                      Save Store Information
                    </button>
                  </div>

                  <h3>🚫 Blacklisted Phones</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Orders from these phone numbers are rejected at checkout.
                  </p>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const phone = blacklistInput.replace(/[\s-]/g, '');
                      if (!/^01\d{9}$/.test(phone)) {
                        showModalAlert('Enter a valid 11-digit Bangladesh mobile number.', 'Validation Error', 'error');
                        return;
                      }
                      if (blacklistedPhones.includes(phone)) {
                        showModalAlert('That phone is already blacklisted.', 'Already Blacklisted', 'warning');
                        return;
                      }
                      try {
                        const next = [...blacklistedPhones, phone];
                        const res = await fetch('/api/settings', {
                          method: 'PUT',
                          credentials: 'include',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ blacklistedPhones: next })
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.message || 'Failed to update blacklist');
                        setBlacklistedPhones(data.blacklistedPhones || next);
                        setBlacklistInput('');
                        showModalAlert('Phone added to the blacklist.', 'Blacklist Updated', 'success');
                      } catch (err) {
                        showModalAlert(err.message, 'Save Failed', 'error');
                      }
                    }}
                    style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', margin: '1rem 0' }}
                  >
                    <input className="form-input" value={blacklistInput} onChange={(e) => setBlacklistInput(e.target.value)} placeholder="01XXXXXXXXX" style={{ flex: '1 1 180px' }} />
                    <button type="submit" className="btn btn-primary">Add Phone</button>
                  </form>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    {blacklistedPhones.length === 0 && <div style={{ color: 'var(--text-muted)' }}>No blacklisted phones.</div>}
                    {blacklistedPhones.map((phone) => (
                      <div key={phone} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.75rem', border: '1px solid var(--border-color)', borderRadius: '0.5rem' }}>
                        <strong>{phone}</strong>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                          onClick={async () => {
                            try {
                              const next = blacklistedPhones.filter((item) => item !== phone);
                              const res = await fetch('/api/settings', {
                                method: 'PUT',
                                credentials: 'include',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ blacklistedPhones: next })
                              });
                              const data = await res.json();
                              if (!res.ok) throw new Error(data.message || 'Failed to update blacklist');
                              setBlacklistedPhones(data.blacklistedPhones || next);
                            } catch (err) {
                              showModalAlert(err.message, 'Save Failed', 'error');
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <hr style={{ margin: '1.5rem 0', borderColor: 'var(--border-color)' }} />

                  <h3>🔐 Change Admin Password</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const currentPassword = e.target.currentPassword.value;
                        const newPassword = e.target.newPassword.value;
                        const confirmPassword = e.target.confirmPassword.value;
                        if (newPassword !== confirmPassword) {
                          showModalAlert('New password and confirmation do not match.', 'Validation Error', 'error');
                          return;
                        }
                        try {
                          const apiUrl = '';
                          const res = await fetch(`${apiUrl}/api/admin/change-password`, {
                            method: 'POST',
                            credentials: 'include',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ currentPassword, newPassword })
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.message || 'Failed to change password');
                          e.target.reset();
                          showModalAlert('Admin password updated successfully!', 'Password Changed', 'success');
                        } catch (err) {
                          showModalAlert(err.message, 'Error', 'error');
                        }
                      }}
                      style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
                    >
                      <div className="form-group">
                        <label className="form-label">Current Password</label>
                        <input type="password" name="currentPassword" className="form-input" required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">New Password (min 8 characters)</label>
                        <input type="password" name="newPassword" className="form-input" minLength={8} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Confirm New Password</label>
                        <input type="password" name="confirmPassword" className="form-input" minLength={8} required />
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                        Update Admin Password
                      </button>
                    </form>
                </div>
              )}

              {/* =============================================================== */}
              {/* 24. BACKUP MODULE */}
              {/* =============================================================== */}
              {activeMenu === 'Backup' && (
                <div style={{ maxWidth: '600px' }}>
                  <h3>💾 Database Backup & Site Maintenance</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                    
                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <h4>Database Backup File</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Generate a snapshot of all products, order checkouts, and customer profiles.</p>
                      <button onClick={() => showModalAlert('Backup generated! File saved to Server: /Server/backups/db_backup_' + Date.now() + '.json', 'Backup Complete', 'success')} className="btn btn-primary" style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
                        Backup Database Now
                      </button>
                    </div>

                    <div style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }}>
                      <h4>System Maintenance Mode</h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>When active, site visitors will see a maintenance message.</p>
                      <button onClick={() => showModalAlert('Maintenance state updated.', 'Maintenance State Updated', 'success')} className="btn btn-outline" style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'red', borderColor: 'red' }}>
                        Activate Maintenance Page
                      </button>
                    </div>

                  </div>
                </div>
              )}

            </div>

          </div>
        )}

      </main>
      </div>

      {/* ========================================================================= */}
      {/* DETAILED PRINTABLE MODAL FOR INVOICE OR PACKING SLIP */}
      {/* ========================================================================= */}
      {selectedOrder && (
        <div className="invoice-modal" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1.5rem' }}>
          <div className="invoice-modal-card" style={{ backgroundColor: '#ffffff', borderRadius: '1rem', padding: '1.25rem', maxWidth: '760px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: 'var(--shadow-lg)' }}>
            
            {/* Printable Container */}
            <div className="invoice-print-area">
              
              {showPackingSlip ? (
                // PACKING SLIP VIEW
                <div>
                  <div style={{ borderBottom: '3px dashed var(--primary)', paddingBottom: '1rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                    <h2 style={{ fontSize: '1.5rem', color: 'var(--primary)', fontWeight: '800', margin: 0 }}>Packing Slip</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.35rem 0 0' }}>{storeInfo.name}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Please check contents before sealing the package</p>
                  </div>
                  
                  <div className="admin-grid-2" style={{ marginBottom: '1.5rem', fontSize: '0.9rem', gap: '1rem' }}>
                    <div>
                      <strong>Delivery Address</strong>
                      <p style={{ margin: '0.25rem 0', fontWeight: 'bold' }}>{selectedOrder.customer_snapshot?.name}</p>
                      <p style={{ margin: 0, color: 'var(--text-muted)' }}>{formatAddress(selectedOrder.customer_snapshot)}</p>
                      <p style={{ margin: 0 }}>Phone: {selectedOrder.customer_snapshot?.phone}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong>Order Details</strong>
                      <p style={{ margin: '0.25rem 0' }}>Order ID: <strong>{selectedOrder.order_number}</strong></p>
                      <p style={{ margin: 0 }}>Date Placed: {formatDhakaDateTime(selectedOrder.created_at)}</p>
                      <p style={{ margin: 0 }}>Courier Partner: Steadfast</p>
                    </div>
                  </div>

                  <div className="invoice-table-wrap">
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #ccc', borderTop: '1px solid #ccc', textAlign: 'left', backgroundColor: '#f9f9f9' }}>
                        <th style={{ padding: '0.5rem' }}>Product</th>
                        <th style={{ padding: '0.5rem' }}>Variant</th>
                        <th style={{ padding: '0.5rem', textAlign: 'center' }}>Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items?.map((item, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '0.5rem' }}>{item.product_name}</td>
                          <td style={{ padding: '0.5rem' }}>{item.variant_name}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 'bold' }}>{item.quantity_kg}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                  <div style={{ borderTop: '1px solid #eee', paddingTop: '1rem', fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Note: Fruits are perishable. Keep them in a ventilated space.
                  </div>
                </div>
              ) : (
                // REGULAR INVOICE VIEW
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', borderBottom: '2px solid var(--primary)', paddingBottom: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                      <div style={{ marginBottom: '0.35rem' }}>
                        <img src="/logo.png" alt={storeInfo.name} style={{ height: '40px', width: 'auto' }} />
                      </div>
                      <p style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0 }}>{storeInfo.name}</p>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.15rem 0 0' }}>{storeInfo.address}</p>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>Phone: {storeInfo.phone}</p>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>{storeInfo.email}</p>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>{storeInfo.website}</p>
                    </div>
                    <div style={{ textAlign: 'right', minWidth: 0, flex: '1 1 180px' }}>
                      <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Customer Invoice</h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.25rem 0 0', overflowWrap: 'anywhere' }}>Order ID: {selectedOrder.order_number}</p>
                    </div>
                  </div>

                  <div className="admin-grid-2" style={{ fontSize: '0.85rem', marginBottom: '1.5rem', gap: '1rem' }}>
                    <div>
                      <h4 style={{ fontWeight: 'bold', color: 'var(--primary)', margin: 0 }}>Delivery Address</h4>
                      <p style={{ fontWeight: 'bold', fontSize: '0.9rem', margin: '0.25rem 0' }}>{selectedOrder.customer_snapshot?.name}</p>
                      <p style={{ color: 'var(--text-muted)', margin: 0 }}>{formatAddress(selectedOrder.customer_snapshot)}</p>
                      <p style={{ margin: 0 }}>Phone: {selectedOrder.customer_snapshot?.phone}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <h4 style={{ fontWeight: 'bold', color: 'var(--primary)', margin: 0 }}>Payment Summary</h4>
                      <p style={{ margin: '0.25rem 0' }}>Date Placed: {formatDhakaDateTime(selectedOrder.created_at)}</p>
                      <p style={{ margin: 0 }}>Method: {paymentMethodLabel(selectedOrder.payment_method)}</p>
                      <p style={{ margin: 0 }}>Payment Status: {paymentStatusLabel(selectedOrder.payment_status)}</p>
                      <p style={{ margin: 0, fontWeight: 'bold' }}>Order Status: {orderStatusLabel(selectedOrder.order_status)}</p>
                    </div>
                  </div>

                  <div className="invoice-table-wrap">
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', borderTop: '1px solid var(--border-color)', textAlign: 'left', backgroundColor: '#fcfaf1' }}>
                        <th style={{ padding: '0.5rem' }}>Product</th>
                        <th style={{ padding: '0.5rem' }}>Variant</th>
                        <th style={{ padding: '0.5rem', textAlign: 'right' }}>Unit Price</th>
                        <th style={{ padding: '0.5rem', textAlign: 'center' }}>Qty</th>
                        <th style={{ padding: '0.5rem', textAlign: 'right' }}>Line Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items?.map((item, idx) => {
                        const qty = Number(item.quantity_kg) || 0;
                        const unit = Number(item.price_per_kg) || 0;
                        const lineTotal = item.subtotal ?? (unit * qty);
                        return (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '0.5rem' }}>{item.product_name}</td>
                          <td style={{ padding: '0.5rem' }}>{item.variant_name}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'right' }}>৳{unit}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'center' }}>{qty}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'right' }}>৳{lineTotal}</td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                  <div className="invoice-items-mobile">
                    {selectedOrder.items?.map((item, idx) => {
                      const qty = Number(item.quantity_kg) || 0;
                      const unit = Number(item.price_per_kg) || 0;
                      const lineTotal = item.subtotal ?? (unit * qty);
                      return (
                        <div key={idx} className="invoice-item-card">
                          <strong>{item.product_name}</strong>
                          <div className="invoice-item-meta"><span>Variant</span><span>{item.variant_name}</span></div>
                          <div className="invoice-item-meta"><span>Unit Price</span><span>৳{unit}</span></div>
                          <div className="invoice-item-meta"><span>Qty</span><span>{qty}</span></div>
                          <div className="invoice-item-meta"><span>Line Total</span><span>৳{lineTotal}</span></div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ width: 'min(100%, 280px)', marginLeft: 'auto', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                      <span>Subtotal</span>
                      <span>৳{selectedOrder.subtotal ?? (selectedOrder.total - selectedOrder.delivery_charge + (selectedOrder.discount_amount || 0))}</span>
                    </div>
                    {(selectedOrder.discount_amount || 0) > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                        <span>Discount{selectedOrder.coupon_code ? ` (${selectedOrder.coupon_code})` : ''}</span>
                        <span>- ৳{selectedOrder.discount_amount}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                      <span>Delivery Charge</span>
                      <span>{deliveryChargeLabel(selectedOrder.delivery_charge)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', borderTop: '2px solid var(--primary)', paddingTop: '0.5rem', fontWeight: 'bold', fontSize: '0.95rem' }}>
                      <span>Grand Total</span>
                      <span>৳{selectedOrder.total}</span>
                    </div>
                    {isUnpaidCod(selectedOrder) && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontWeight: 'bold' }}>
                        <span>Amount Due (COD)</span>
                        <span>৳{amountDueCod(selectedOrder)}</span>
                      </div>
                    )}
                  </div>

                  <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <p style={{ margin: 0, fontWeight: 700, color: 'var(--primary)' }}>Thank you for shopping with {storeInfo.name}.</p>
                    <p style={{ margin: '0.35rem 0 0' }}>Returns: contact us within 24 hours of delivery with your Order ID and photos if items arrive damaged. See amairafruits.com/refund-policy.</p>
                  </div>
                </div>
              )}

            </div>

            {/* Print Modal Controllers */}
            <div className="invoice-modal-actions" style={{ display: 'flex', gap: '1rem', marginTop: '2rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <button onClick={() => window.print()} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                Print Document 🖨️
              </button>
              <button onClick={() => setSelectedOrder(null)} className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                Close Preview
              </button>
            </div>

          </div>
        </div>
      )}

      {/* PREMIUM CUSTOM DIALOG MODAL */}
      {dialogOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '1.5rem',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '1rem',
            padding: '2rem',
            maxWidth: '450px',
            width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            position: 'relative',
            border: '1px solid var(--border-color)',
            animation: 'slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
            overflow: 'hidden'
          }}>
            {/* Top status bar/indicator */}
            <div style={{
              height: '5px',
              width: '100%',
              position: 'absolute',
              top: 0,
              left: 0,
              backgroundColor: dialogType === 'success' ? '#135d27' :
                               dialogType === 'danger' ? '#e62c2c' :
                               dialogType === 'warning' ? '#e67e22' : '#3498db'
            }} />

            {/* Close button at corner */}
            <button 
              onClick={() => setDialogOpen(false)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: 'none',
                border: 'none',
                fontSize: '1.5rem',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                lineHeight: 1,
                padding: '0.25rem',
                transition: 'color 0.2s',
                zIndex: 10
              }}
              onMouseEnter={(e) => e.target.style.color = '#e62c2c'}
              onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
              aria-label="Close Dialog"
            >
              &times;
            </button>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem', marginTop: '0.5rem' }}>
              <span style={{
                fontSize: '1.5rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1
              }}>
                {dialogType === 'success' && '✅'}
                {dialogType === 'danger' && '❌'}
                {dialogType === 'warning' && '⚠️'}
                {dialogType === 'info' && '🔔'}
              </span>
              <h3 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.25rem', fontWeight: '800' }}>
                {dialogTitle}
              </h3>
            </div>
            
            <p style={{ margin: '0 0 2rem 0', color: 'var(--text-main)', fontSize: '0.95rem', lineHeight: '1.5' }}>
              {dialogMessage}
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              {dialogConfirmCallback ? (
                <>
                  <button 
                    onClick={() => setDialogOpen(false)}
                    className="btn btn-outline"
                    style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      setDialogOpen(false);
                      if (dialogConfirmCallback) dialogConfirmCallback();
                    }}
                    className="btn btn-primary"
                    style={{ 
                      padding: '0.5rem 1.25rem', 
                      fontSize: '0.85rem', 
                      backgroundColor: dialogType === 'danger' ? '#e62c2c' : dialogType === 'success' ? '#135d27' : '#135d27', 
                      borderColor: dialogType === 'danger' ? '#e62c2c' : dialogType === 'success' ? '#135d27' : '#135d27' 
                    }}
                  >
                    Confirm Action
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => setDialogOpen(false)}
                  className="btn btn-primary"
                  style={{ 
                    padding: '0.5rem 1.5rem', 
                    fontSize: '0.85rem',
                    backgroundColor: '#135d27',
                    borderColor: '#135d27'
                  }}
                >
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </section>
  );
}
