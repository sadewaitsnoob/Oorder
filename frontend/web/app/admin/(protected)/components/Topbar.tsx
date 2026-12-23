"use client"

import React from 'react'
import SiteLogo from '@/components/brand/SiteLogo'

function Topbar() {
  return (
    <div className='w-full bg-white border border-b border-black/10 h-14 flex items-center p-5'>
      <SiteLogo
        className='h-8 max-w-[120px]'
        fallback={<span className='font-semibold'>Oorder</span>}
      />
    </div>
  )
}

export default Topbar
