const SERVICES = {
  auth:    'http://localhost:5001',
  category:'http://localhost:5002',
  product: 'http://localhost:5003',
  order:   'http://localhost:5004',
  admin:   'http://localhost:5005',
}

export const apiRegister = (data: { name: string; email: string; password: string }) =>
  fetch(`${SERVICES.auth}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(r => r.json())

export const apiLogin = (data: { email: string; password: string }) =>
  fetch(`${SERVICES.auth}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(r => r.json())


export const apiGetProducts = (categoryId?: number, search?: string) => {
  let url = `${SERVICES.product}/api/product?`
  if (categoryId) url += `categoryId=${categoryId}&`
  if (search)     url += `search=${encodeURIComponent(search)}`
  return fetch(url).then(r => r.json())
}

export const apiGetProduct = (id: number) =>
  fetch(`${SERVICES.product}/api/product/${id}`).then(r => r.json())

export const apiCreateProduct = (data: object) =>
  fetch(`${SERVICES.product}/api/product`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(r => r.json())

export const apiUpdateProduct = (id: number, data: object) =>
  fetch(`${SERVICES.product}/api/product/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(r => r.json())

export const apiDeleteProduct = (id: number) =>
  fetch(`${SERVICES.product}/api/product/${id}`, { method: 'DELETE' }).then(r => r.json())

export const apiDecreaseStock = (productId: number, quantity: number) =>
  fetch(`${SERVICES.product}/api/product/${productId}/decrease`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  }).then(r => r.json())


export const apiGetCart = (userId: number) =>
  fetch(`${SERVICES.order}/api/order/cart/${userId}`).then(r => r.json())

export const apiAddToCart = (userId: number, item: {
  productId: number
  productName: string
  imageUrl?: string
  price: number
  quantity: number
}) =>
  fetch(`${SERVICES.order}/api/order/cart/${userId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  }).then(r => r.json())

export const apiRemoveFromCart = (userId: number, productId: number) =>
  fetch(`${SERVICES.order}/api/order/cart/${userId}/${productId}`, {
    method: 'DELETE',
  }).then(r => r.json())

export const apiClearCart = (userId: number) =>
  fetch(`${SERVICES.order}/api/order/cart/${userId}`, { method: 'DELETE' }).then(r => r.json())


export const apiCheckout = (userId: number, deliveryAddress: string, userEmail?: string) =>
  fetch(`${SERVICES.order}/api/order/checkout/${userId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deliveryAddress, userEmail }),
  }).then(r => r.json())

export const apiGetUserOrders = (userId: number) =>
  fetch(`${SERVICES.order}/api/order/user/${userId}`).then(r => r.json())

export const apiGetAllOrders = () =>
  fetch(`${SERVICES.order}/api/order/all`).then(r => r.json())