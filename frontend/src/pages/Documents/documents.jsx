import React, { useContext } from "react";
import { IoDownloadOutline } from "react-icons/io5";
import { ProjectContext } from "../../context/context";
import Navbar from "../../components/NavBar/navBar";
import EntrepreneurSidebar from "../../components/Sidebar/EntreprenuerSidebar";
import Footer from "../../components/footer/footer";

export default function Documents() {
  const { allDocuments, uploadDocument, handleFileChange, uploading } =
    useContext(ProjectContext);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar/>
      <div className="flex flex-col lg:flex-row">
        <EntrepreneurSidebar />
        <div className="flex-1 px-4 sm:px-6 lg:px-10 mt-6 lg:mt-7">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <div>
              <h2 className="font-bold text-2xl">Documents</h2>
              <p className="text-gray-400 mt-1">
                Manage your startup's important files
              </p>
            </div>
            <div>
              <input
                type="file"
                id="fileInput"
                className="hidden"
                onChange={handleFileChange}
              />
              <label
                htmlFor="fileInput"
                className="cursor-pointer bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-600 transition"
              >
                <IoDownloadOutline className="text-2xl" />
                {uploading ? "Uploading..." : "Upload Document"}
              </label>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            <div className="w-full lg:w-64 h-auto lg:h-96 shadow-xl shadow-gray-300 bg-white rounded-lg p-5 flex-shrink-0">
              <p className="text-xl font-semibold">Storage</p>

              <div className="flex justify-between mt-6">
                <p className="text-lg font-semibold text-gray-500">Used</p>
                <p className="text-lg font-semibold text-gray-700">12.5 GB</p>
              </div>

              <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                <div
                  className="bg-blue-500 h-2.5 rounded-full"
                  style={{ width: "62%" }}
                ></div>
              </div>

              <div className="flex justify-between mt-3">
                <p className="text-lg font-semibold text-gray-500">Available</p>
                <p className="text-lg font-semibold text-gray-700">7.5 GB</p>
              </div>

              <div className="w-full h-[1px] bg-gray-300 mt-5"></div>

              <p className="mt-4 text-md font-semibold text-gray-600">
                Quick Access
              </p>
              <ul className="mt-3 space-y-2 text-gray-600">
                <li className="cursor-pointer hover:text-black">Recent Files</li>
                <li className="cursor-pointer hover:text-black">Shared with Me</li>
                <li className="cursor-pointer hover:text-black">Starred</li>
                <li className="cursor-pointer hover:text-black">Trash</li>
              </ul>
            </div>

            <div className="flex-1">
              <h3 className="text-lg font-semibold mb-4">All Documents</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {allDocuments.length > 0 ? (
                  allDocuments.map((doc) => (
                    <div
                      key={doc._id}
                      className="p-4 bg-white shadow rounded-lg hover:shadow-lg transition"
                    >
                      <p className="font-semibold text-gray-700 truncate">
                        {doc.fileName}
                      </p>
                      <p className="text-sm text-gray-500">{doc.type}</p>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-500 text-sm mt-2 inline-block"
                      >
                        View / Download
                      </a>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">No documents uploaded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer/>
    </div>
  );
}