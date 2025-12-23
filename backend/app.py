from flask import Flask, request, jsonify, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from werkzeug.utils import secure_filename
import os
import time

app = Flask(__name__, static_folder='../frontend', static_url_path='')

# Load configuration from environment variables
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:16032002@localhost/contact_manager'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SQLALCHEMY_ECHO'] = True

# Define the folder where images will be uploaded
UPLOAD_FOLDER = os.path.abspath('../frontend/uploads/images')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure the upload folder exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
    app.logger.info(f"Created upload folder: {UPLOAD_FOLDER}")
else:
    app.logger.info(f"Upload folder exists: {UPLOAD_FOLDER}")

# Initialize database and migration tool
db = SQLAlchemy(app)
migrate = Migrate(app, db)

# Define Contact model
class Contact(db.Model):
    __tablename__ = 'contacts'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    email = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(15), nullable=False)
    image = db.Column(db.String(255), nullable=True)


@app.route('/contacts', methods=['GET'])
def get_contacts():
    try:
        contacts = Contact.query.all()
        return jsonify([{
            'id': contact.id,
            'name': contact.name,
            'address': contact.address,
            'email': contact.email,
            'phone': contact.phone,
            # Ensure the image path is constructed without redundancy
            'image': f"/uploads/images/{contact.image}" if contact.image else '/static/images/Profile Icon.webp'
        } for contact in contacts]), 200
    except Exception as e:
        app.logger.error(f'Error retrieving contacts: {e}')
        return jsonify({'message': 'Error retrieving contacts'}), 500



# Add a new contact
@app.route('/contact', methods=['POST'])
def add_contact():
    if 'image' not in request.files:
        return jsonify({'message': 'No image part'}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({'message': 'No selected file'}), 400

    data = request.form

    # Check if the email or phone number already exists in the database
    existing_contact = Contact.query.filter(
        (Contact.email == data['email']) | (Contact.phone == data['phone'])
    ).first()

    if existing_contact:
        # Return a message indicating the email or phone is already taken
        return jsonify({
            'message': 'A contact with the same email or phone number already exists.'
        }), 400

    try:
        # Generate a unique filename with timestamp
        image_filename = f"{int(time.time())}_{secure_filename(file.filename)}"
        image_path = os.path.join(app.config['UPLOAD_FOLDER'], image_filename)

        app.logger.info(f"Image file to save: {image_path}")  # Logging the save path

        # Save the file
        file.save(image_path)
        app.logger.info(f"Image saved successfully at: {image_path}")

        # Create the new contact entry
        contact = Contact(
            name=data['name'],
            address=data['address'],
            email=data['email'],
            phone=data['phone'],
            image=image_filename  # Save the filename in the database
        )
        db.session.add(contact)
        db.session.commit()

        return jsonify({'message': 'Contact added successfully'}), 201
    except Exception as e:
        app.logger.error(f'Error adding contact: {e}')
        db.session.rollback()
        return jsonify({'message': 'Error adding contact'}), 500



# Delete a contact
@app.route('/contact/<int:id>', methods=['DELETE'])
def delete_contact(id):
    contact = Contact.query.get(id)
    if not contact:
        return jsonify({'message': 'Contact not found'}), 404

    try:
        db.session.delete(contact)
        db.session.commit()
        return jsonify({'message': 'Contact deleted successfully'}), 200
    except Exception as e:
        app.logger.error(f'Error deleting contact: {e}')  # Log the error
        db.session.rollback()
        return jsonify({'message': 'Error deleting contact'}), 500
    

@app.route('/contact/<int:id>', methods=['PUT'])
def update_contact(id):
    data = request.form  # Get form data
    name = data.get('name')
    address = data.get('address')
    email = data.get('email')
    phone = data.get('phone')
    
    # Handle image if present
    image = request.files.get('image')
    image_path = None
    if image:
        # Save the image and get the path
        image_path = save_image(image)

    # Update contact in the database
    contact = Contact.query.get(id)
    if contact:
        contact.name = name
        contact.address = address
        contact.email = email
        contact.phone = phone
        if image_path:
            contact.image = image_path

        db.session.commit()  # Save changes to the database
        return jsonify({'message': 'Contact updated successfully'}), 200
    return jsonify({'error': 'Contact not found'}), 404



# Serve uploaded images
@app.route('/uploads/images/<path:filename>')
def uploaded_file(filename):
    try:
        # Ensure the correct directory and file are being served
        app.logger.info(f"Serving image: {filename}")
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)
    except Exception as e:
        app.logger.error(f"Error serving image: {e}")
        return jsonify({'message': 'Error serving image'}), 404


# Serve the frontend
@app.route('/')
def index():
    return app.send_static_file('index.html')


if __name__ == '__main__':
    app.run(debug=True)
