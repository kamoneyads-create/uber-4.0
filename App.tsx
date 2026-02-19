
import React, { useState, useEffect, useRef } from 'react';
import { AppView, TripRequest } from './types';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Earnings from './pages/Earnings';
import Inbox from './pages/Inbox';
import Profile from './pages/Profile';
import ProfileDetail from './pages/ProfileDetail';
import PublicProfile from './pages/PublicProfile';
import EditProfile from './pages/EditProfile';
import Account from './pages/Account';
import Documents from './pages/Documents';
import TripDocuments from './pages/TripDocuments';
import Verification from './pages/Verification';
import Vehicles from './pages/Vehicles';
import AddVehicle from './pages/AddVehicle';
import PayoutInfo from './pages/PayoutInfo';
import BottomNav from './components/BottomNav';
import { generateTripRequest } from './services/geminiService';

const STORAGE_KEYS = {
  USER: 'UBER_V5_USER_DATA',
  ONLINE: 'UBER_V5_ONLINE_STATUS',
  IS_LOGGED_IN: 'UBER_V5_AUTH'
};

const WHITE_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [arrowAnimate, setArrowAnimate] = useState(false);
  const [screenSlide, setScreenSlide] = useState(false);

  useEffect(() => {
    // Animação da seta voando ocorre aos 5 segundos
    const arrowTimer = setTimeout(() => setArrowAnimate(true), 5000);
    
    // O slide da tela ocorre aos 7 segundos
    const screenTimer = setTimeout(() => {
      setScreenSlide(true);
      // Callback de finalização após o término da transição CSS
      setTimeout(onComplete, 700);
    }, 7000);

    return () => { 
      clearTimeout(arrowTimer); 
      clearTimeout(screenTimer); 
    };
  }, [onComplete]);

  return (
    <div className={`fixed inset-0 z-[10000] bg-black flex flex-col items-center justify-center transition-transform duration-700 ease-in-out ${screenSlide ? '-translate-x-full' : 'translate-x-0'}`}>
      <div className="flex flex-col items-start gap-2 overflow-hidden px-4 select-none">
        <h1 className="text-white text-[64px] font-black tracking-tighter leading-none">Uber</h1>
        <div className={`transition-all duration-1000 ease-in-out ${arrowAnimate ? 'translate-x-[400%] opacity-0' : 'translate-x-0 opacity-100'}`}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 12H20M20 12L14 6M20 12L14 6M20 12L14 18" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [isOnline, setIsOnline] = useState(() => localStorage.getItem(STORAGE_KEYS.ONLINE) === 'true');
  const [hasVerified, setHasVerified] = useState(false); 
  const [newRequest, setNewRequest] = useState<TripRequest | null>(null);
  const [pendingOnline, setPendingOnline] = useState(false);
  
  const lastRequestIdsRef = useRef<string[]>([]);
  const lastTripIndexRef = useRef<number | undefined>(undefined);
  const isFetchingRef = useRef(false);
  
  const [userData, setUserData] = useState(() => {
    const defaultData = {
      name: 'Motorista Parceiro',
      city: 'São Paulo',
      vehicle: 'Volkswagen Polo',
      licensePlate: 'SHX2H74',
      bankAccount: 'XXXXXXX54',
      language: 'Português (Brasil)',
      profileImage: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=300&h=300&fit=crop',
      vehicleImage: WHITE_IMAGE,
      tripType: 'UberX',
      rating: 5.00,
      vehicles: [
        {
          id: 'v1',
          name: 'Volkswagen Polo',
          plate: 'SHX2H74',
          image: WHITE_IMAGE,
          active: true
        }
      ]
    };
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (!parsed.vehicles) {
        parsed.vehicles = [{
          id: 'v1',
          name: parsed.vehicle,
          plate: parsed.licensePlate,
          image: parsed.vehicleImage,
          active: true
        }];
      }
      if (!parsed.bankAccount) parsed.bankAccount = 'XXXXXXX54';
      return parsed;
    }
    return defaultData;
  });

  const persistUserData = (newData: any) => {
    setUserData((prev: any) => {
      const updatedMain = { ...prev, ...newData };
      let updatedVehicles = updatedMain.vehicles || prev.vehicles;
      if (newData.vehicleImage || newData.vehicle || newData.licensePlate) {
        updatedVehicles = updatedVehicles.map((v: any) => {
          if (v.active) {
            return {
              ...v,
              name: newData.vehicle || v.name,
              plate: newData.licensePlate || v.plate,
              image: newData.vehicleImage || v.image
            };
          }
          return v;
        });
      }
      const finalState = { ...updatedMain, vehicles: updatedVehicles };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(finalState));
      return finalState;
    });
    localStorage.setItem(STORAGE_KEYS.IS_LOGGED_IN, 'true');
    setIsLoggedIn(true);
  };

  const handleSetOnline = (status: boolean) => {
    if (status) {
      if (hasVerified) {
        setIsOnline(true);
        localStorage.setItem(STORAGE_KEYS.ONLINE, 'true');
      } else {
        setPendingOnline(true);
        setCurrentView(AppView.VERIFICATION);
      }
    } else {
      setIsOnline(false);
      localStorage.setItem(STORAGE_KEYS.ONLINE, 'false');
      setNewRequest(null);
    }
  };

  const selectVehicle = (id: string) => {
    const updatedVehicles = userData.vehicles.map((v: any) => ({
      ...v,
      active: v.id === id
    }));
    const activeV = updatedVehicles.find((v: any) => v.active);
    persistUserData({ 
      vehicles: updatedVehicles,
      vehicle: activeV.name,
      licensePlate: activeV.plate,
      vehicleImage: activeV.image
    });
  };

  const addVehicle = (name: string, plate: string, image?: string) => {
    const newVehicle = {
      id: `v-${Date.now()}`,
      name,
      plate,
      image: image || WHITE_IMAGE,
      active: false
    };
    persistUserData({ vehicles: [...userData.vehicles, newVehicle] });
  };

  const deleteVehicle = (id: string) => {
    if (userData.vehicles.length <= 1) return;
    const vehicleToDelete = userData.vehicles.find((v: any) => v.id === id);
    const updatedVehicles = userData.vehicles.filter((v: any) => v.id !== id);
    if (vehicleToDelete?.active && updatedVehicles.length > 0) {
      updatedVehicles[0].active = true;
      const newActive = updatedVehicles[0];
      persistUserData({ 
        vehicles: updatedVehicles,
        vehicle: newActive.name,
        licensePlate: newActive.plate,
        vehicleImage: newActive.image
      });
    } else {
      persistUserData({ vehicles: updatedVehicles });
    }
  };

  const handleVerificationSuccess = () => {
    setHasVerified(true);
    if (pendingOnline) {
      setIsOnline(true);
      localStorage.setItem(STORAGE_KEYS.ONLINE, 'true');
      setPendingOnline(false);
    }
    setCurrentView(AppView.DASHBOARD);
  };

  const handleSetView = (view: AppView) => {
    setCurrentView(view);
  };

  useEffect(() => {
    let timer: any;
    const triggerDispatch = async () => {
      if (!isOnline || newRequest || isFetchingRef.current) return;
      isFetchingRef.current = true;
      try {
        const generated = await generateTripRequest(userData.city, userData.tripType, lastTripIndexRef.current);
        if (isOnline && !newRequest && !lastRequestIdsRef.current.includes(generated.id)) {
          setNewRequest(generated as unknown as TripRequest);
          lastRequestIdsRef.current = [generated.id, ...lastRequestIdsRef.current.slice(0, 10)];
          lastTripIndexRef.current = (generated as any).index;
        }
      } catch (e) { console.error(e); } finally { isFetchingRef.current = false; }
    };
    if (isOnline && !newRequest) timer = setTimeout(triggerDispatch, 14000);
    return () => clearTimeout(timer);
  }, [isOnline, newRequest, userData.city, userData.tripType]);

  const renderView = () => {
    if (!isLoggedIn) {
      if (currentView === AppView.REGISTER) return <Register onBack={() => handleSetView(AppView.LOGIN)} onComplete={(data) => { persistUserData(data); handleSetView(AppView.DASHBOARD); }} />;
      return <Login onLogin={() => { setIsLoggedIn(true); return true; }} onRegister={() => handleSetView(AppView.REGISTER)} />;
    }

    switch (currentView) {
      case AppView.DASHBOARD: return <Dashboard isOnline={isOnline} setIsOnline={handleSetOnline} activeRequest={newRequest} onAccept={() => setNewRequest(null)} onDecline={() => setNewRequest(null)} userCity={userData.city} currentView={currentView} />;
      case AppView.EARNINGS: return <Earnings />;
      case AppView.INBOX: return <Inbox />;
      case AppView.PROFILE: return <Profile userName={userData.name} profileImage={userData.profileImage} onLogout={() => { localStorage.clear(); setIsLoggedIn(false); setCurrentView(AppView.LOGIN); }} onDetail={() => handleSetView(AppView.PROFILE_DETAIL)} onEdit={() => handleSetView(AppView.EDIT_PROFILE)} onAccount={() => handleSetView(AppView.ACCOUNT)} onBack={() => handleSetView(AppView.DASHBOARD)} />;
      case AppView.VERIFICATION: return <Verification onContinue={handleVerificationSuccess} onCancel={() => setCurrentView(AppView.DASHBOARD)} profileImage={userData.profileImage} />;
      case AppView.PROFILE_DETAIL: return <ProfileDetail userName={userData.name} profileImage={userData.profileImage} onBack={() => handleSetView(AppView.PROFILE)} onPublicProfile={() => handleSetView(AppView.PUBLIC_PROFILE)} />;
      case AppView.PUBLIC_PROFILE: return <PublicProfile userName={userData.name} profileImage={userData.profileImage} city={userData.city} vehicle={userData.vehicle} language={userData.language} onBack={() => handleSetView(AppView.PROFILE_DETAIL)} />;
      case AppView.EDIT_PROFILE: return (
        <EditProfile 
          userData={userData} 
          onSave={(data) => { 
            persistUserData(data); 
            handleSetView(AppView.PROFILE); 
          }} 
          onDeleteVehicle={() => {
            const activeId = userData.vehicles.find((v: any) => v.active)?.id;
            if (activeId) {
              deleteVehicle(activeId);
              handleSetView(AppView.PROFILE);
            }
          }}
          onBack={() => handleSetView(AppView.PROFILE)} 
        />
      );
      case AppView.ACCOUNT: return <Account vehicleName={userData.vehicle} licensePlate={userData.licensePlate} vehicleImage={userData.vehicleImage} onBack={() => handleSetView(AppView.PROFILE)} onLogout={() => { localStorage.clear(); setIsLoggedIn(false); setCurrentView(AppView.LOGIN); }} onDocuments={() => handleSetView(AppView.DOCUMENTS)} onVehicles={() => handleSetView(AppView.VEHICLES)} onPayoutInfo={() => handleSetView(AppView.PAYOUT_INFO)} />;
      case AppView.PAYOUT_INFO: return <PayoutInfo bankAccount={userData.bankAccount} onBack={() => handleSetView(AppView.ACCOUNT)} />;
      case AppView.VEHICLES: return <Vehicles vehicles={userData.vehicles} onBack={() => handleSetView(AppView.ACCOUNT)} onAddVehicle={() => handleSetView(AppView.ADD_VEHICLE)} onSelectVehicle={selectVehicle} onDeleteVehicle={deleteVehicle} />;
      case AppView.ADD_VEHICLE: return <AddVehicle onBack={() => handleSetView(AppView.VEHICLES)} onAdd={(name, plate, img) => { addVehicle(name, plate, img); handleSetView(AppView.VEHICLES); }} />;
      case AppView.DOCUMENTS: return <Documents onBack={() => handleSetView(AppView.ACCOUNT)} onViewAll={() => handleSetView(AppView.TRIP_DOCUMENTS)} />;
      case AppView.TRIP_DOCUMENTS: return <TripDocuments onBack={() => handleSetView(AppView.DOCUMENTS)} />;
      default: return <Dashboard isOnline={isOnline} setIsOnline={handleSetOnline} activeRequest={newRequest} onAccept={() => setNewRequest(null)} onDecline={() => setNewRequest(null)} userCity={userData.city} currentView={currentView} />;
    }
  };

  const showNav = isLoggedIn && !isOnline && [AppView.DASHBOARD, AppView.EARNINGS, AppView.INBOX, AppView.PROFILE].includes(currentView);

  return (
    <div className="h-screen w-full flex flex-col bg-white relative overflow-hidden">
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
      <main className="flex-1 relative bg-white overflow-hidden">{renderView()}</main>
      {showNav && <BottomNav currentView={currentView} setView={handleSetView} />}
    </div>
  );
};

export default App;
