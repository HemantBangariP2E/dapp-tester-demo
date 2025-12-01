import React from 'react';

const BalanceActions: React.FC = () => {
  // Mock function for write operation
  const handleWriteBalance = async () => {
    console.log('Simulating a blockchain write transaction...');
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate async delay
    console.log('Write transaction completed: 100 Koot transferred.');
  };

  // Mock function for read operation
  const handleReadBalance = async () => {
    console.log('Fetching balance...');
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate async delay
    console.log('Balance fetched: 500 Koot.');
  };

  // Mock function for dummy balance
  const handleDummyBalance = async () => {
    console.log('Returning dummy balance...');
    await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate async delay
    console.log('Dummy balance: 999 Koot.');
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-[#eef1ff] to-[#dce1ff]">
      <div className="p-6 bg-white rounded-lg shadow-lg w-96">
        <h2 className="text-xl font-bold text-center mb-4">Balance Actions</h2>
        <button
          onClick={handleWriteBalance}
          className="flex items-center justify-center w-full mb-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all duration-300"
        >
          <span className="mr-2">
            <i className="fas fa-paper-plane"></i>
          </span>
          Get Koot Balance (Write)
        </button>
        <button
          onClick={handleReadBalance}
          className="flex items-center justify-center w-full mb-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-300"
        >
          <span className="mr-2">
            <i className="fas fa-eye"></i>
          </span>
          Get Balance (Read)
        </button>
        <button
          onClick={handleDummyBalance}
          className="flex items-center justify-center w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-300"
        >
          <span className="mr-2">
            <i className="fas fa-eye"></i>
          </span>
          Get Balance (Dummy)
        </button>
      </div>
    </div>
  );
};

export default BalanceActions;
