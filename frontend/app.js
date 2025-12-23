// Hash Table class to store contact data
class HashTable {
    constructor(size) {
        this.size = size;
        this.table = new Array(size).fill(null).map(() => []);
    }

    hash(key) {
        const keyString = String(key); // Convert key to string
        let hash = 0;
        for (let i = 0; i < keyString.length; i++) {
            hash = (hash + keyString.charCodeAt(i)) % this.size;
        }
        return hash;
    }

    set(phoneNumber, contact) {
        const index = this.hash(phoneNumber);
        const bucket = this.table[index];
    
        // Check if the contact with the same phone number already exists
        for (let i = 0; i < bucket.length; i++) {
            if (bucket[i][0] === phoneNumber) {
                console.log(`Error: Contact with phone number ${phoneNumber} already exists.`);
                showMessage(`Error: Contact with phone number ${phoneNumber} already exists.`, true);
                return; // Prevent overwriting or adding
            }
        }
        
        // If not found, add new contact
        bucket.push([phoneNumber, contact]);
        console.log(`Added contact: ${contact.name} (Phone: ${phoneNumber})`);
        // showMessage(`Contact added: ${contact.name}`, false);
    }
    
    
    

    get(key) {
        const index = this.hash(key);
        const bucket = this.table[index];
        for (let i = 0; i < bucket.length; i++) {
            if (bucket[i][0] === key) {
                return bucket[i][1];
            }
        }
        return undefined;
    }

    delete(key) {
        const index = this.hash(key);
        const bucket = this.table[index];
        for (let i = 0; i < bucket.length; i++) {
            if (bucket[i][0] === key) {
                bucket.splice(i, 1);
                console.log(`Deleted contact: ${key}`);
                return;
            }
        }
    }

    getAll() {
        let allEntries = [];
        this.table.forEach(bucket => {
            bucket.forEach(entry => allEntries.push(entry));
        });
        return allEntries;
    }
}

// Instantiate hash table for storing contacts
const contactTable = new HashTable(100);

// DOM element references
const form = document.getElementById("myForm");
const fileInput = document.getElementById("imgInput");
const userName = document.getElementById("name");
const address = document.getElementById("address");
const email = document.getElementById("email");
const phone = document.getElementById("phone");
const userInfo = document.getElementById("data");
const modal = document.getElementById("userForm");
const imagePreview = document.getElementById("imagePreview");

let isEdit = false, editId;

// Load contacts from the server and store in hash table
async function loadContacts() {
    try {
        const response = await fetch('/contacts');
        if (!response.ok) throw new Error('Network response was not ok');
        const contacts = await response.json();
        
        console.log('Loaded contacts:', contacts); // Log loaded contacts

        contacts.forEach(contact => {
            contactTable.set(contact.id, contact);
        });
        
        console.log('Contacts in hash table:', contactTable.getAll()); // Log hash table contents
        showInfo();
    } catch (error) {
        console.error('Error loading contacts:', error);
        showMessage('Failed to load contacts', true);
    }
}



function showInfo() {
    userInfo.innerHTML = '';
    const contacts = contactTable.getAll();
    console.log('Displaying contacts:', contacts);
    contacts.forEach(([id, contact], index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>
                <img 
                    src="${contact.image || './image/Profile Icon.webp'}"
                    alt="Profile Image" 
                    width="50" 
                    height="50"
                >
            </td>
            <td>${contact.name}</td>
            <td>${contact.address}</td>
            <td>${contact.email}</td>
            <td>${contact.phone}</td>
            <td>
                <button class="btn btn-info btn-sm" onclick="viewContact('${contact.id}')">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-warning btn-sm" onclick="editContact('${contact.id}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteContact('${contact.id}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;

        userInfo.appendChild(row);
    });
}



form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const imageUrl = await getImageUrl();

    const contact = {
        id: isEdit ? editId : new Date().getTime().toString(),
        name: userName.value,
        address: address.value,
        email: email.value,
        phone: phone.value,
        image: imageUrl
    };

    console.log('Contact to be submitted:', contact);

    try {
        if (isEdit) {
            await updateContact(editId, contact); // Use editId here
            isEdit = false; // Reset edit mode
            editId = null; // Clear edit ID
        } else {
            await addContact(contact);
        }

        // Reset form fields
        form.reset();
        imagePreview.src = './image/Profile Icon.webp'; // Reset image preview

        // Redirect to home page
        window.location.href = '/'; // Adjust the path to your home page if necessary
    } catch (error) {
        console.error('Error during submission:', error);
        showMessage('Submission failed', true);
    }
});




function viewContact(id) {
    console.log('View contact ID:', id);
    
    const contact = contactTable.get(Number(id)); // Ensure this matches your hash table structure

    if (contact) {
        console.log('Contact found:', contact);
        
        // Fill the fields in the form
        document.getElementById('name').value = contact.name;
        document.getElementById('email').value = contact.email;
        document.getElementById('phone').value = contact.phone;
        document.getElementById('address').value = contact.address;
        document.getElementById('imagePreview').src = contact.image;

        // Disable the inputs to make them read-only
        document.getElementById('name').disabled = true;
        document.getElementById('email').disabled = true;
        document.getElementById('phone').disabled = true;
        document.getElementById('address').disabled = true;
        document.getElementById('imgInput').style.display = 'none'; // Hide the image input

          // Hide the submit button
          document.querySelector('.submit').style.display = 'none';

        // Update modal title
        document.querySelector('.modal-title').textContent = 'View Contact';

        // Show the modal
        const userFormModal = new bootstrap.Modal(document.getElementById('userForm'));
        userFormModal.show();
    } else {
        console.log('Contact not found for viewing');
    }
}







// Function to get the image URL
async function getImageUrl() {
    if (fileInput.files[0]) {
        try {
            return await getBase64(fileInput.files[0]);
        } catch (error) {
            console.error('Error converting image to base64:', error);
        }
    } else if (isEdit) {
        return contactTable.get(editId)?.image || './image/Profile Icon.webp';
    }
    return './image/Profile Icon.webp';
}

// Add a new contact to the hash table and server
async function addContact(contact) {
    try {
        console.log('Adding contact:', contact); // Log the contact being added

        // Check for existing contact by phone number
        const existingContact = contactTable.get(contact.phone);
        console.log('Existing contact:', existingContact); // Log the existing contact found

        if (existingContact) {
            // Show a message if the contact already exists
            showMessage('Contact with this phone number already exists!', true, 3000);
            return; // Stop the function if the number exists
        }

        const formData = new FormData();
        formData.append('name', contact.name);
        formData.append('address', contact.address);
        formData.append('email', contact.email);
        formData.append('phone', contact.phone);

        // Check if a file is selected before appending
        if (fileInput.files.length > 0) {
            formData.append('image', fileInput.files[0]); // Append the actual file
        }

        const response = await fetch('/contact', {
            method: 'POST',
            body: formData
        });

        // Log the network response
        console.log('Response status:', response.status);
        console.log('Response body:', await response.text()); // Log the response body

        if (!response.ok) throw new Error('Network response was not ok');

        // Store the new contact in the contactTable
        contactTable.set(String(contact.phone), contact); // Updated line
        showInfo();
    } catch (error) {
        console.error('Error adding contact:', error);
        showMessage('Failed to add contact' , true);
    }
}






// Function to edit a contact
function editContact(id) {
    console.log('Edit contact ID:', id);
    
    const contact = contactTable.get(Number(id));

    if (contact) {
        isEdit = true; // Set edit mode
        editId = id; // Store the ID of the contact being edited

        // Fill the fields in the form
        document.getElementById('name').value = contact.name;
        document.getElementById('email').value = contact.email;
        document.getElementById('phone').value = contact.phone;
        document.getElementById('address').value = contact.address;
        document.getElementById('imagePreview').src = contact.image;

        // Enable the inputs to make them editable
        document.getElementById('name').disabled = false;
        document.getElementById('email').disabled = false;
        document.getElementById('phone').disabled = false;
        document.getElementById('address').disabled = false;
        document.getElementById('imgInput').style.display = 'block';

        // Show the submit button
        document.querySelector('.submit').style.display = 'block';
        document.querySelector('.submit').textContent = 'Update';

        // Update modal title
        document.querySelector('.modal-title').textContent = 'Edit Contact';

        // Show the modal
        const userFormModal = new bootstrap.Modal(document.getElementById('userForm'));
        userFormModal.show();
    } else {
        console.log('Contact not found for editing');
    }
}


// Update contact in hash table and server
async function updateContact(id, updatedContact) {
    try {
        const formData = new FormData();
        formData.append('name', updatedContact.name);
        formData.append('address', updatedContact.address);
        formData.append('email', updatedContact.email);
        formData.append('phone', updatedContact.phone);
        if (fileInput.files[0]) {
            formData.append('image', fileInput.files[0]);
        }

        const response = await fetch(`/contact/${id}`, {
            method: 'PUT',
            body: formData
        });
        if (!response.ok) throw new Error('Network response was not ok');

        showInfo();
    } catch (error) {
        console.error('Error updating contact:', error);
        showMessage('Failed to update contact', true);
    }
}

//delete
// Delete contact
async function deleteContact(id) {
    try {
        const response = await fetch(`/contact/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Network response was not ok');

        // Remove the contact from the hash table
        contactTable.delete(id);

        // Refresh the contact list
        await loadContacts(); // Reload contacts
        showMessage('Contact deleted successfully');
        window.location.reload(); // Refresh the page

    } catch (error) {
        console.error('Error deleting contact:', error);
        showMessage('Failed to delete contact', true);
    }
}







// Function to convert image file to base64
function getBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// Preview image when selected
fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result; // Set the preview source
        };
        reader.readAsDataURL(fileInput.files[0]);
    }
});

// Show message function
function showMessage(message, isError = false) {
    const messageDiv = document.getElementById('message');
    if (messageDiv) {  // Ensure messageDiv exists
        messageDiv.textContent = message;
        messageDiv.className = isError ? 'error' : 'success';
        messageDiv.style.display = 'block';
    }
}

// Call loadContacts when the page loads
document.addEventListener('DOMContentLoaded', () => {
    loadContacts();
    document.querySelector('.searchBtn').addEventListener('click', () => {
        const searchTerm = document.querySelector('#searchInput').value;
        searchContacts(searchTerm);
    });
});


const contactsHashTable = {}; // Replace with your hash table implementation

// Function to search contacts
function searchContacts(searchTerm) {
    const normalizedSearchTerm = searchTerm.toLowerCase().trim();

    // Check for empty search term
    if (!normalizedSearchTerm) {
        showMessage('Please enter a search term', true);
        showInfo(); // Show all contacts if the search term is empty
        return;
    }

    const results = contactTable.getAll().filter(([id, contact]) =>
        contact.name.toLowerCase().includes(normalizedSearchTerm) ||
        contact.email.toLowerCase().includes(normalizedSearchTerm) ||
        contact.phone.includes(normalizedSearchTerm)
    );

    // Display search results
    if (results.length === 0) {
        showMessage('No contacts found matching your search', true);
        userInfo.innerHTML = ''; // Clear the display
    } else {
        hideMessage(); // Hide any previous messages
        displaySearchResults(results); // Call your function to display results
    }
}


function displaySearchResults(results) {
    userInfo.innerHTML = ''; // Clear previous results

    results.forEach((contact, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>
                <img 
                    src="${contact[1].image || './image/Profile Icon.webp'}"
                    alt="Profile Image" 
                    width="50" 
                    height="50"
                >
            </td>
            <td>${contact[1].name}</td>
            <td>${contact[1].address}</td>
            <td>${contact[1].email}</td>
            <td>${contact[1].phone}</td>
            <td>
                <button class="btn btn-info btn-sm" onclick="viewContact('${contact[0]}')">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-warning btn-sm" onclick="editContact('${contact[0]}')">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteContact('${contact[0]}')">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        userInfo.appendChild(row);
    });
}


// Event listener for search button
document.getElementById('searchButton').addEventListener('click', () => {
    const searchTerm = document.getElementById('searchInput').value;
    searchContacts(searchTerm);
});

// Allow pressing "Enter" to trigger the search
document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const searchTerm = e.target.value;
        searchContacts(searchTerm);
    }
});


// Message display functions
function showMessage(message, isError = false) {
    const messageDiv = document.getElementById('message');
    if (messageDiv) {
        messageDiv.textContent = message;
        messageDiv.className = isError ? 'error' : 'success';
        messageDiv.style.display = 'block';
    }
}

function hideMessage() {
    const messageDiv = document.getElementById('message');
    if (messageDiv) {
        messageDiv.style.display = 'none';
    }
}

