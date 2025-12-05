import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Loading from './Loading';
import BooksTable from '../components/BooksTable';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { booksAPI, authorsAPI } from '../services/api';

const Books = () => {
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [editingRowId, setEditingRowId] = useState(null);
  const [editName, setEditName] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newBook, setNewBook] = useState({
    author_id: '',
    name: '',
    page_count: '',
  });
  const { isAuthenticated } = useAuth();

  // Sync search term with URL params
  useEffect(() => {
    const search = searchParams.get('search') || '';
    setSearchTerm(search);
  }, [searchParams]);

  // Fetch data using API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [booksData, authorsData] = await Promise.all([
          booksAPI.getAll(),
          authorsAPI.getAll()
        ]);
        setBooks(Array.isArray(booksData) ? booksData : [booksData]);
        setAuthors(Array.isArray(authorsData) ? authorsData : [authorsData]);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  // Filter books based on search
  const filteredBooks = books.filter((book) => {
    if (!searchTerm.trim()) return true;
    return Object.values(book).some((value) =>
      String(value).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Delete book handler
  const deleteBook = async (id, name) => {
    if (!isAuthenticated) {
      alert('Please sign in to delete books');
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        await booksAPI.delete(id);
        setBooks((prevBooks) => prevBooks.filter((book) => book.id !== id));
        setEditingRowId(null);
        setEditName('');
      } catch (error) {
        console.error('Error deleting book:', error);
        alert('Failed to delete book. Please try again.');
      }
    }
  };

  // Add new book handler
  const handleAddNew = async () => {
    if (!isAuthenticated) {
      alert('Please sign in to add new books');
      return;
    }
    if (!newBook.author_id || !newBook.name || !newBook.page_count) {
      alert('All fields are required');
      return;
    }

    const newBookObject = {
      author_id: parseInt(newBook.author_id),
      name: newBook.name,
      page_count: parseInt(newBook.page_count),
    };

    try {
      const createdBook = await booksAPI.create(newBookObject);
      setBooks((prevBooks) => [...prevBooks, createdBook]);
      setNewBook({ author_id: '', name: '', page_count: '' });
      setShowModal(false);
    } catch (error) {
      console.error('Error creating book:', error);
      alert('Failed to create book. Please try again.');
    }
  };

  const handleOpenModal = () => {
    if (!isAuthenticated) {
      alert('Please sign in to add new books');
      return;
    }
    setShowModal(true);
  };

  // Save edited book handler
  const handleSaveBook = async (id) => {
    const book = books.find(b => b.id === id);
    if (!book) return;

    const updatedBook = {
      ...book,
      name: editName
    };

    try {
      await booksAPI.update(id, updatedBook);
      setBooks(
        books.map((book) =>
          book.id === id ? updatedBook : book
        )
      );
      setEditingRowId(null);
      setEditName('');
    } catch (error) {
      console.error('Error updating book:', error);
      alert('Failed to update book. Please try again.');
    }
  };

  return (
    <div className="py-6">
      <Header addNew={handleOpenModal} title="Books List" />
      {books.length > 0 ? (
        <BooksTable
          books={filteredBooks}
          authors={authors}
          editingRowId={editingRowId}
          setEditingRowId={setEditingRowId}
          editName={editName}
          setEditName={setEditName}
          setBooks={setBooks}
          deleteBook={deleteBook}
          onSave={handleSaveBook}
          isAuthenticated={isAuthenticated}
        />
      ) : (
        <Loading />
      )}
      <Modal
        title="New Book"
        save={handleAddNew}
        cancel={() => setShowModal(false)}
        show={showModal}
        setShow={setShowModal}
      >
        <div className="flex flex-col gap-4 w-full">
          <div>
            <label htmlFor="name" className="block text-gray-700 font-medium mb-1">
              Book Name
            </label>
            <input
              id="name"
              type="text"
              value={newBook.name}
              onChange={(e) => setNewBook({ ...newBook, name: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Book Name"
              required
            />
          </div>
          <div>
            <label htmlFor="page_count" className="block text-gray-700 font-medium mb-1">
              Number of Pages
            </label>
            <input
              id="page_count"
              type="number"
              value={newBook.page_count}
              onChange={(e) => setNewBook({ ...newBook, page_count: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Page Count"
              required
            />
          </div>
          <div>
            <label htmlFor="author_id" className="block text-gray-700 font-medium mb-1">
              Author
            </label>
            <select
              id="author_id"
              value={newBook.author_id}
              onChange={(e) => setNewBook({ ...newBook, author_id: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              required
            >
              <option value="" disabled>Select an Author</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.first_name} {author.last_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Books;