import React, { useState } from 'react'
import { useLocation } from 'react-router-dom'
import usrImg from '../assets/usr.png'
import { useAuth } from '../context/AuthContext'
import LoginModal from './LoginModal'

const Topbar = () => {
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const [showLoginModal, setShowLoginModal] = useState(false)
  const path = location.pathname;
  const title = {
    '/': {
      title: 'Shop',
      subtitle: 'Shop > Books',
    },
      
    '/stores': {
      title: 'Stores',
      subtitle: 'Admin > Stores',
    },
    '/author': {
      title: 'Authors',
      subtitle: 'Admin > Authors',
    },
    '/books': {
      title: 'Books',
      subtitle: 'Admin > Books',
    },
    '/store/:storeId': {
      title: 'Store Inventory',
      subtitle: 'Admin > Store Inventory',
    },
    '/browsebooks': {
      title: 'Browse Books',
      subtitle: 'Shop > Books',
    },
    '/browseauthors': {
      title: 'Browse Authors',
      subtitle: 'Shop > Authors',
    },
  }

  return (
    <div className='h-24 border-b border-b-secondary-text flex justify-between items-center'>
      <div className='flex flex-col justify-start items-start '>
        <p className='text-lg text-secondary-text'>{title[path]?.title}</p>
        <p className='font-light text-secondary-text'>{title[path]?.subtitle}</p>

      </div>
      <div className='flex-1 flex justify-end items-center gap-3'>
        {isAuthenticated ? (
          <>
            <img src={usrImg} alt="profile" className='rounded' />
            <p className='text-secondary-text font-light'>{user?.name}</p>
            <button
              onClick={logout}
              className='px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 text-secondary-text rounded'
            >
              Sign Out
            </button>
          </>
        ) : (
          <button
            onClick={() => setShowLoginModal(true)}
            className='px-4 py-2 text-sm bg-main hover:opacity-90 text-white rounded'
          >
            Sign In
          </button>
        )}
      </div>

      <LoginModal show={showLoginModal} setShow={setShowLoginModal} />
    </div>
  )
}

export default Topbar