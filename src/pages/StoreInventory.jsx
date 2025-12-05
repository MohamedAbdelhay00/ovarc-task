import { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import Header from '../components/Header';
import Table from '../components/Table/Table';
import { useAuth } from '../context/AuthContext';
import { FaEdit, FaTrash, FaSave, FaTimes } from 'react-icons/fa';
import { booksAPI, authorsAPI, storesAPI, inventoryAPI } from '../services/api';

const StoreInventory = () => {
  const { storeId } = useParams();
  const [searchParams] = useSearchParams();
  const searchTerm = searchParams.get('search') || '';
  const { isAuthenticated } = useAuth();

  // Data state
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stores, setStores] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI state
  const [activeTab, setActiveTab] = useState('books');
  const [showModal, setShowModal] = useState(false);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editPrice, setEditPrice] = useState('');

  // Modal state
  const [selectedBookId, setSelectedBookId] = useState('');
  const [newBookPrice, setNewBookPrice] = useState('');
  const [bookSearchTerm, setBookSearchTerm] = useState('');

  // Fetch all data using API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [booksData, authorsData, storesData, inventoryData] = await Promise.all([
          booksAPI.getAll(),
          authorsAPI.getAll(),
          storesAPI.getAll(),
          inventoryAPI.getAll()
        ]);

        setBooks(Array.isArray(booksData) ? booksData : []);
        setAuthors(Array.isArray(authorsData) ? authorsData : []);
        setStores(Array.isArray(storesData) ? storesData : []);
        setInventory(Array.isArray(inventoryData) ? inventoryData : []);
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('Failed to load data. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Create lookup maps
  const authorMap = useMemo(() => {
    return authors.reduce((map, author) => {
      map[author.id] = `${author.first_name} ${author.last_name}`;
      return map;
    }, {});
  }, [authors]);

  const currentStore = useMemo(() => {
    return stores.find(store => store.id === parseInt(storeId, 10));
  }, [stores, storeId]);

  // Get books in this store's inventory
  const storeInventoryData = useMemo(() => {
    const storeInventoryItems = inventory.filter(
      item => item.store_id === parseInt(storeId, 10)
    );

    let inventoryBooks = books
      .filter(book => storeInventoryItems.some(item => item.book_id === book.id))
      .map(book => {
        const inventoryItem = storeInventoryItems.find(item => item.book_id === book.id);
        return {
          ...book,
          inventoryId: inventoryItem.id,
          price: inventoryItem.price,
          author: authorMap[book.author_id] || 'Unknown Author'
        };
      });

    // Apply search filter
    if (searchTerm.trim()) {
      const lowerSearch = searchTerm.toLowerCase();
      inventoryBooks = inventoryBooks.filter(book =>
        book.name.toLowerCase().includes(lowerSearch) ||
        book.author.toLowerCase().includes(lowerSearch) ||
        book.id.toString().includes(lowerSearch)
      );
    }

    return inventoryBooks;
  }, [books, inventory, storeId, authorMap, searchTerm]);

  // Get authors with their books in this store
  const storeAuthorData = useMemo(() => {
    const storeInventoryItems = inventory.filter(
      item => item.store_id === parseInt(storeId, 10)
    );

    const authorsInStore = {};

    storeInventoryItems.forEach(item => {
      const book = books.find(b => b.id === item.book_id);
      if (!book) return;

      const authorId = book.author_id;
      const authorName = authorMap[authorId] || 'Unknown Author';

      if (!authorsInStore[authorId]) {
        authorsInStore[authorId] = {
          id: authorId,
          name: authorName,
          bookCount: 0,
          totalValue: 0,
          books: []
        };
      }

      authorsInStore[authorId].bookCount++;
      authorsInStore[authorId].totalValue += item.price;
      authorsInStore[authorId].books.push({
        id: book.id,
        name: book.name,
        price: item.price,
        inventoryId: item.id
      });
    });

    let authorsList = Object.values(authorsInStore);

    // Apply search filter
    if (searchTerm.trim()) {
      const lowerSearch = searchTerm.toLowerCase();
      authorsList = authorsList.filter(author =>
        author.name.toLowerCase().includes(lowerSearch) ||
        author.books.some(book => book.name.toLowerCase().includes(lowerSearch))
      );
    }

    return authorsList;
  }, [books, inventory, storeId, authorMap, searchTerm]);

  // Get available books (not in inventory) for adding
  const availableBooks = useMemo(() => {
    const inventoryBookIds = inventory
      .filter(item => item.store_id === parseInt(storeId, 10))
      .map(item => item.book_id);

    let available = books.filter(book => !inventoryBookIds.includes(book.id));

    // Apply book search filter
    if (bookSearchTerm.trim()) {
      const lowerSearch = bookSearchTerm.toLowerCase();
      available = available.filter(book =>
        book.name.toLowerCase().includes(lowerSearch) ||
        authorMap[book.author_id]?.toLowerCase().includes(lowerSearch)
      );
    }

    return available.slice(0, 7); // Limit to 7 books as per requirements
  }, [books, inventory, storeId, authorMap, bookSearchTerm]);

  // Delete book from inventory
  const handleDelete = async (inventoryId) => {
    if (!isAuthenticated) {
      alert('Please sign in to delete items from inventory');
      return;
    }

    if (window.confirm('Are you sure you want to remove this book from the store inventory?')) {
      try {
        await inventoryAPI.delete(inventoryId);
        setInventory(prev => prev.filter(item => item.id !== inventoryId));
      } catch (error) {
        console.error('Error deleting inventory item:', error);
        alert('Failed to delete item. Please try again.');
      }
    }
  };

  // Start editing price
  const handleEditStart = (row) => {
    if (!isAuthenticated) {
      alert('Please sign in to edit prices');
      return;
    }
    setEditingRowId(row.inventoryId);
    setEditPrice(row.price.toString());
  };

  // Save edited price
  const handleEditSave = async (row) => {
    const price = parseFloat(editPrice);
    if (isNaN(price) || price <= 0) {
      alert('Please enter a valid price greater than 0');
      return;
    }

    const inventoryItem = inventory.find(item => item.id === row.inventoryId);
    const updatedItem = { ...inventoryItem, price };

    try {
      await inventoryAPI.update(row.inventoryId, updatedItem);
      setInventory(prev =>
        prev.map(item => (item.id === row.inventoryId ? updatedItem : item))
      );
      setEditingRowId(null);
      setEditPrice('');
    } catch (error) {
      console.error('Error updating inventory item:', error);
      alert('Failed to update price. Please try again.');
    }
  };

  // Cancel editing
  const handleEditCancel = () => {
    setEditingRowId(null);
    setEditPrice('');
  };

  // Add new book to inventory
  const handleAddBook = async () => {
    if (!isAuthenticated) {
      alert('Please sign in to add books to inventory');
      setShowModal(false);
      return;
    }

    if (!selectedBookId || !newBookPrice) {
      alert('Please select a book and enter a price');
      return;
    }

    const price = parseFloat(newBookPrice);
    if (isNaN(price) || price <= 0) {
      alert('Please enter a valid price greater than 0');
      return;
    }

    const newInventoryItem = {
      book_id: parseInt(selectedBookId, 10),
      store_id: parseInt(storeId, 10),
      price: price
    };

    try {
      const createdItem = await inventoryAPI.create(newInventoryItem);
      setInventory(prev => [...prev, createdItem]);
      setShowModal(false);
      setSelectedBookId('');
      setNewBookPrice('');
      setBookSearchTerm('');
    } catch (error) {
      console.error('Error adding book to inventory:', error);
      alert('Failed to add book. Please try again.');
    }
  };

  // Modal controls
  const openModal = () => {
    if (!isAuthenticated) {
      alert('Please sign in to add books to inventory');
      return;
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedBookId('');
    setNewBookPrice('');
    setBookSearchTerm('');
  };

  // Table columns for Books tab
  const bookColumns = useMemo(
    () => [
      {
        accessorKey: 'id',
        header: 'Book ID',
        enableSorting: true,
      },
      {
        accessorKey: 'name',
        header: 'Name',
        enableSorting: true,
      },
      {
        accessorKey: 'page_count',
        header: 'Pages',
        enableSorting: true,
      },
      {
        accessorKey: 'author',
        header: 'Author',
        enableSorting: true,
      },
      {
        accessorKey: 'price',
        header: 'Price',
        enableSorting: true,
        cell: ({ row }) => {
          const isEditing = editingRowId === row.original.inventoryId;

          if (isEditing) {
            return (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 w-24"
                  onClick={(e) => e.stopPropagation()}
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSave(row.original);
                  }}
                  className="text-green-600 hover:text-green-800"
                  title="Save"
                >
                  <FaSave />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditCancel();
                  }}
                  className="text-gray-600 hover:text-gray-800"
                  title="Cancel"
                >
                  <FaTimes />
                </button>
              </div>
            );
          }

          return `$${row.original.price.toFixed(2)}`;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const isEditing = editingRowId === row.original.inventoryId;

          return (
            <div className="flex gap-2">
              {!isEditing && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditStart(row.original);
                    }}
                    className={`text-blue-600 hover:text-blue-800 ${!isAuthenticated ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title={isAuthenticated ? 'Edit' : 'Sign in to edit'}
                    disabled={!isAuthenticated}
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(row.original.inventoryId);
                    }}
                    className={`text-red-600 hover:text-red-800 ${!isAuthenticated ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title={isAuthenticated ? 'Delete' : 'Sign in to delete'}
                    disabled={!isAuthenticated}
                  >
                    <FaTrash />
                  </button>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [editingRowId, editPrice, isAuthenticated]
  );

  // Table columns for Authors tab
  const authorColumns = useMemo(
    () => [
      {
        accessorKey: 'id',
        header: 'Author ID',
        enableSorting: true,
      },
      {
        accessorKey: 'name',
        header: 'Author Name',
        enableSorting: true,
      },
      {
        accessorKey: 'bookCount',
        header: 'Books Count',
        enableSorting: true,
      },
      {
        accessorKey: 'totalValue',
        header: 'Total Inventory Value',
        enableSorting: true,
        cell: ({ row }) => `$${row.original.totalValue.toFixed(2)}`,
      },
    ],
    []
  );

  if (loading) {
    return <div className="py-6 text-center">Loading...</div>;
  }

  return (
    <div className="py-6">
      <div className="flex mb-4 w-full justify-center items-center">
        <button
          onClick={() => setActiveTab('books')}
          className={`px-4 border-b-2 py-2 ${activeTab === 'books' ? 'border-b-main' : 'border-b-transparent'}`}
        >
          Books
        </button>
        <button
          onClick={() => setActiveTab('authors')}
          className={`px-4 border-b-2 py-2 ${activeTab === 'authors' ? 'border-b-main' : 'border-b-transparent'}`}
        >
          Authors
        </button>
      </div>

      <Header
        addNew={openModal}
        title={`${currentStore?.name || 'Store'} Inventory`}
        buttonTitle="Add to inventory"
      />

      {activeTab === 'books' ? (
        storeInventoryData.length > 0 ? (
          <Table data={storeInventoryData} columns={bookColumns} onRowClick={() => {}} />
        ) : (
          <p className="text-gray-600 p-4">No books found in this store.</p>
        )
      ) : (
        storeAuthorData.length > 0 ? (
          <Table data={storeAuthorData} columns={authorColumns} onRowClick={() => {}} />
        ) : (
          <p className="text-gray-600 p-4">No authors with books in this store.</p>
        )
      )}

      <Modal
        title="Add Book to Store Inventory"
        save={handleAddBook}
        cancel={closeModal}
        show={showModal}
        setShow={setShowModal}
      >
        <div className="flex flex-col gap-4 w-full">
          <div>
            <label htmlFor="book_search" className="block text-gray-700 font-medium mb-1">
              Search Books
            </label>
            <input
              id="book_search"
              type="text"
              value={bookSearchTerm}
              onChange={(e) => setBookSearchTerm(e.target.value)}
              className="border border-gray-300 rounded p-2 w-full mb-2"
              placeholder="Search by book title or author..."
            />
          </div>

          <div>
            <label htmlFor="book_select" className="block text-gray-700 font-medium mb-1">
              Select Book
            </label>
            <select
              id="book_select"
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="border border-gray-300 rounded p-2 w-full"
            >
              <option value="">-- Select a book --</option>
              {availableBooks.map(book => (
                <option key={book.id} value={book.id}>
                  {book.name} - {authorMap[book.author_id] || 'Unknown Author'}
                </option>
              ))}
            </select>
            <p className="text-sm text-gray-500 mt-1">
              Showing up to 7 available books. Use search to find more.
            </p>
          </div>

          <div>
            <label htmlFor="price" className="block text-gray-700 font-medium mb-1">
              Price
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              value={newBookPrice}
              onChange={(e) => setNewBookPrice(e.target.value)}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Price (e.g., 29.99)"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default StoreInventory;
