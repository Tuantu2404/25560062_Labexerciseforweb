const API_URL = 'http://localhost:5001/api/v1/products';

// Hiển thị lỗi trực tiếp lên giao diện nếu kết nối backend thất bại[cite: 8, 12]
function showError(message) {
    const errorBanner = document.getElementById('errorBanner');
    errorBanner.innerText = message;
    errorBanner.style.display = 'block';
}

function hideError() {
    const errorBanner = document.getElementById('errorBanner');
    errorBanner.style.display = 'none';
}

document.addEventListener('DOMContentLoaded', () => {
    loadProducts();

    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await addProduct();
        });
    }
});

// 1. Tải danh sách sản phẩm (Hỗ trợ lọc theo category)[cite: 6, 12]
async function loadProducts() {
    try {
        hideError();
        const selectedCategory = document.getElementById('categoryFilter').value;
        let url = API_URL;

        if (selectedCategory && selectedCategory !== 'All Categories') {
            url += `?category=${encodeURIComponent(selectedCategory)}`;
        }

        const response = await fetch(url);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || `HTTP error! Status: ${response.status}`);
        }

        renderTable(result.data);
    } catch (error) {
        console.error('Could not load products:', error);
        showError(`Error fetching products: ${error.message}`);
    }
}

// 2. Vẽ bảng dữ liệu
function renderTable(products) {
    const tbody = document.querySelector('#productTable tbody');
    tbody.innerHTML = '';

    if (!products || products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center;">No products found</td></tr>`;
        return;
    }

    products.forEach(product => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${product.id}</td>
            <td>${product.name}</td>
            <td>${Number(product.price).toLocaleString()} VND</td>
            <td>${product.category || 'General'}</td>
            <td>
                <button class="btn-edit" onclick="enableEdit(${product.id}, '${product.name}', ${product.price}, '${product.category || 'General'}')">Edit</button>
                <button class="btn-delete" onclick="deleteProduct(${product.id})">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// 3. Thêm sản phẩm mới (POST)[cite: 10, 11]
async function addProduct() {
    const name = document.getElementById('name').value.trim();
    const price = document.getElementById('price').value.trim();
    const category = document.getElementById('category').value.trim();

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, price: Number(price), category })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Failed to add product');

        document.getElementById('productForm').reset();
        loadProducts();
    } catch (error) {
        showError(`Error adding product: ${error.message}`);
    }
}

// 4. Xóa sản phẩm (DELETE)[cite: 11]
async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Failed to delete product');

        loadProducts();
    } catch (error) {
        showError(`Error deleting product: ${error.message}`);
    }
}

// 5. Chuyển dòng sang chế độ chỉnh sửa (Inline Edit)[cite: 7]
function enableEdit(id, name, price, category) {
    const tbody = document.querySelector('#productTable tbody');
    const rows = tbody.getElementsByTagName('tr');

    for (let row of rows) {
        if (row.cells[0].innerText == id) {
            row.innerHTML = `
                <td>${id}</td>
                <td><input type="text" id="editName_${id}" value="${name}"></td>
                <td><input type="number" id="editPrice_${id}" value="${price}"></td>
                <td><input type="text" id="editCategory_${id}" value="${category}"></td>
                <td>
                    <button class="btn-save" onclick="saveEdit(${id})">Save</button>
                    <button class="btn-delete" onclick="loadProducts()">Cancel</button>
                </td>
            `;
            break;
        }
    }
}

// 6. Gửi request PUT để lưu cập nhật[cite: 7, 11]
async function saveEdit(id) {
    const name = document.getElementById(`editName_${id}`).value.trim();
    const price = document.getElementById(`editPrice_${id}`).value.trim();
    const category = document.getElementById(`editCategory_${id}`).value.trim();

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, price: Number(price), category })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Failed to update product');

        loadProducts();
    } catch (error) {
        showError(`Error updating product: ${error.message}`);
    }
}